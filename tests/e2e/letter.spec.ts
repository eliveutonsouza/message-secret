import { expect, test } from "@playwright/test";
import { PrismaClient, type Prisma } from "@prisma/client";
import { hashSync } from "bcryptjs";
import { randomUUID } from "node:crypto";

const prisma = new PrismaClient();
const DAY = 24 * 60 * 60 * 1000;
const CONTENT = "TEXTO-SECRETO <b>oi</b>\nsegunda linha";

let ownerId: string;

async function createUser() {
  const user = await prisma.user.create({
    data: { email: `${randomUUID()}@example.com`, name: "Pessoa de Teste" },
  });
  return user.id;
}

function createLetter(data: Partial<Prisma.LetterUncheckedCreateInput> = {}) {
  return prisma.letter.create({
    data: {
      userId: ownerId,
      title: "Para você",
      content: CONTENT,
      releaseDate: new Date(Date.now() - DAY),
      status: "ACTIVE",
      paymentStatus: "PAID",
      uniqueLink: randomUUID(),
      ...data,
    },
  });
}

test.beforeAll(async () => {
  ownerId = await createUser();
});

test.afterAll(async () => {
  await prisma.user.deleteMany({ where: { email: { endsWith: "@example.com" } } });
  await prisma.$disconnect();
});

test("antes da data nenhuma resposta traz o texto da carta", async ({
  page,
}) => {
  const letter = await createLetter({ releaseDate: new Date(Date.now() + DAY) });
  const bodies: Promise<string>[] = [];
  page.on("response", (response) => {
    bodies.push(response.text().catch(() => ""));
  });

  await page.goto(`/letter/${letter.uniqueLink}`);
  await expect(page.getByText("Ela será revelada em:").filter({ visible: true })).toBeVisible();
  await page.waitForLoadState("networkidle");

  const received = (await Promise.all(bodies)).join("\n");
  expect(received).toContain("Para você");
  expect(received).not.toContain("TEXTO-SECRETO");
  expect(received).not.toContain("@example.com");
});

test("no dia a carta abre, conta uma visualização e mostra HTML como texto", async ({
  page,
}) => {
  const letter = await createLetter();

  const html = await (await page.request.get(`/letter/${letter.uniqueLink}`)).text();
  expect(html).not.toContain("TEXTO-SECRETO");

  await page.goto(`/letter/${letter.uniqueLink}`);
  await expect(page.getByText("TEXTO-SECRETO <b>oi</b>")).toBeVisible();
  await expect(page.getByText("Visualizada 1 vez(es)")).toBeVisible();
});

test("o limite de visualizações vale mesmo com acessos simultâneos", async ({
  browser,
}) => {
  const letter = await createLetter({ maxViews: 1 });
  const pages = await Promise.all([1, 2, 3].map(() => browser.newPage()));

  await Promise.all(
    pages.map((page) => page.goto(`/letter/${letter.uniqueLink}`))
  );
  await Promise.all(
    pages.map((page) =>
      expect(
        page
          .getByText(/Carta Liberada!|Limite Atingido/)
          .filter({ visible: true })
      ).toBeVisible()
    )
  );

  const opened = await Promise.all(
    pages.map((page) => page.getByText("TEXTO-SECRETO").count())
  );
  expect(opened.reduce((total, count) => total + count, 0)).toBe(1);
  const { viewCount } = await prisma.letter.findUniqueOrThrow({
    where: { id: letter.id },
  });
  expect(viewCount).toBe(1);
  await Promise.all(pages.map((page) => page.close()));
});

test("carta com senha só abre com a senha certa, que não vai para a URL", async ({
  page,
}) => {
  const letter = await createLetter({ accessPassword: hashSync("1234", 4) });
  await page.goto(`/letter/${letter.uniqueLink}`);
  const password = page.getByRole("textbox", {
    name: "Digite a senha de acesso",
  });

  await password.fill("errada");
  await page.getByRole("button", { name: "Acessar Carta" }).click();
  await expect(page.getByText("Senha incorreta").first()).toBeVisible();

  await password.fill("1234");
  await page.getByRole("button", { name: "Acessar Carta" }).click();
  await expect(page.getByText("TEXTO-SECRETO")).toBeVisible();
  expect(page.url()).not.toContain("1234");
});

test("só o dono edita a carta, e só enquanto é rascunho", async ({
  browser,
  baseURL,
}) => {
  const signIn = async (userId: string) => {
    const context = await browser.newContext();
    const sessionToken = randomUUID();
    await prisma.session.create({
      data: { sessionToken, userId, expires: new Date(Date.now() + DAY) },
    });
    await context.addCookies([
      { name: "authjs.session-token", value: sessionToken, url: baseURL! },
    ]);
    return context.newPage();
  };
  const draft = await createLetter({
    status: "DRAFT",
    paymentStatus: "PENDING",
    accessPassword: "hash-da-senha",
    releaseDate: new Date(Date.now() + DAY),
  });
  const sealed = await createLetter({ releaseDate: new Date(Date.now() + DAY) });

  const otherPage = await signIn(await createUser());
  const deniedResponse = await otherPage.goto(
    `/dashboard/edit-letter?id=${draft.id}`
  );
  await expect(otherPage.getByText("Perdido no Espaço")).toBeVisible();
  expect(await deniedResponse?.text()).not.toContain("TEXTO-SECRETO");

  const page = await signIn(ownerId);
  await page.goto(`/dashboard/edit-letter?id=${draft.id}`);
  await expect(
    page.getByRole("textbox", { name: "Título da Carta" })
  ).toHaveValue("Para você");
  expect(await page.content()).not.toContain("hash-da-senha");

  await page.goto(`/dashboard/edit-letter?id=${sealed.id}`);
  await expect(page).toHaveURL(new RegExp(`preview-letter/${sealed.id}`));

  const response = await page.request.put(`/api/letters/${sealed.id}`, {
    data: { title: "Outro título" },
  });
  expect(response.status()).toBe(409);
});
