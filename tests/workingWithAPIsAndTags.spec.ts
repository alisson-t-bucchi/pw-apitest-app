import { test, expect } from '@playwright/test';
import tags from '../test-data/tags.json';
import { request } from 'node:http';

test.beforeEach(async ({ page }) => {
  // Intercepta a requisição para a API de tags
  await page.route('https://conduit-api.bondaracademy.com/api/tags', async route => {

    await route.fulfill({
      body: JSON.stringify(tags),
    });
  });
    
  await page.goto('https://conduit.bondaracademy.com/');
  await page.getByText("Sign in").click()
  await page.getByRole('textbox', {name: "Email"}).fill('atbuchi@gmail.com')
  await page.getByRole('textbox', {name: "Password"}).fill('admin123')
  await page.getByRole('button').click()
})

test('title and mocked tags displayed', async ({ page }) => {
  await expect(page.locator('.navbar-brand')).toHaveText('conduit');

  for (const tag of tags.tags) {
    await expect(page.locator('.tag-list')).toContainText(tag);
  }

  await page.route('*/**/api/articles*', async route => {
    const response = await route.fetch()
    const responseBody = await response.json()
    responseBody.articles[0].title = 'This is a mocked article title';
    responseBody.articles[0].description = 'This is a mocked article description';

    await route.fulfill({ 
      body: JSON.stringify(responseBody)
    });
  })

  await page.getByText('Global Feed').click();
  await expect(page.locator('.article-preview').first().locator('h1')).toContainText('This is a mocked article title');
  await expect(page.locator('.article-preview').first().locator('p')).toContainText('This is a mocked article description');

});

test('delete article', async ({ page, request }) => {
  const response = await request.post('https://conduit-api.bondaracademy.com/api/users/login', {
    data: { 
      user: { 
        email: 'atbuchi@gmail.com', 
        password: 'admin123' }
    }
  })

  const responseBody = await response.json()
  const accessToken = responseBody.user.token;
  
  const articleResponse = await request.post('https://conduit-api.bondaracademy.com/api/articles',
  {
    headers: {
      Authorization: `Token ${accessToken}`,
    },
    data: {
      article: {
        title: "new title",
        description: "new subject",
        body: "blablabla"
      }
    }
  })

  expect(articleResponse.status()).toEqual(201)

  await page.getByText('Global Feed').click()
  await page.getByText('new title').click()
  await page.getByRole('button', {name: "Delete article"}).first().click()

})