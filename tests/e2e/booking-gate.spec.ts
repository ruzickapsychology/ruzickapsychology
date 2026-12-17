import { expect, test } from "@playwright/test";

// Booking gate (17 Dec 2026). The relay and Psychology Today are fulfilled
// locally: these tests never send an inquiry or load the real profile.
const RELAY = "https://eseospace-leads.vercel.app/api/lead";
const PT_PROFILE = /^https:\/\/www\.psychologytoday\.com\/us\/therapists\//;

test.beforeEach(async ({ page }) => {
  await page.route(
    /^https:\/\/([a-z0-9-]+\.)*psychologytoday\.com\//,
    (route) =>
      route.fulfill({
        contentType: "text/html",
        body: "<!doctype html><title>Psychology Today stub</title>",
      }),
  );
});

test("the footer's Psychology Today link opens the on-site gate", async ({
  page,
}) => {
  await page.goto("/");
  const footer = page.locator('[data-slot="site-footer"]');
  await expect(
    footer.locator('a[href*="psychologytoday.com"]').filter({ visible: true }),
  ).toHaveCount(0);
  const link = footer.getByRole("link", { name: "Psychology Today" });
  await expect(link).toHaveAttribute("href", "/book?to=psychologytoday");
  await link.click();
  await expect(page).toHaveURL(/\/book\?to=psychologytoday$/);
  await expect(
    page.getByRole("heading", { level: 1, name: /Psychology Today/ }),
  ).toBeVisible();
});

test("the gate is noindex and keeps a no-script link", async ({ request }) => {
  const html = await (await request.get("/book?to=psychologytoday")).text();
  expect(html).toMatch(/<meta name="robots" content="noindex/);
  expect(html).toMatch(
    /<noscript>[\s\S]*psychologytoday\.com\/us\/therapists[\s\S]*<\/noscript>/,
  );
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).not.toContain("/book");
});

test("the gate asks first, sends a booking lead, then goes on", async ({
  page,
}) => {
  const sent: unknown[] = [];
  await page.route(RELAY, async (route) => {
    if (route.request().method() === "POST")
      sent.push(route.request().postDataJSON());
    await route.fulfill({
      contentType: "application/json",
      body: JSON.stringify({ ok: true }),
    });
  });

  await page.goto("/book?to=psychologytoday");
  const go = page.getByRole("button", { name: /Continue to Psychology Today/ });
  await go.click();
  await expect(page.locator('form [role="alert"]')).toHaveCount(3);
  expect(sent).toHaveLength(0);

  await page.getByLabel("Your name (required)").fill("Test Person");
  await page.getByLabel("Email address (required)").fill("test@example.com");
  await page.getByLabel("Phone number (required)").fill("5855550100");
  await page.waitForTimeout(1100);
  await go.click();
  await expect(page).toHaveURL(PT_PROFILE);
  expect(sent).toHaveLength(1);
  expect(sent[0]).toMatchObject({
    site: "ruzickapsychology.com",
    form: "booking",
    firstName: "Test",
    lastName: "Person",
    email: "test@example.com",
    phone: "5855550100",
    page: "/book?to=psychologytoday",
  });

  // Same visit: the form is skipped.
  await page.goto("/book?to=psychologytoday");
  await expect(
    page.getByText("already has your details from this visit"),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /Continue to Psychology Today/ }),
  ).toHaveAttribute("href", PT_PROFILE);
});
