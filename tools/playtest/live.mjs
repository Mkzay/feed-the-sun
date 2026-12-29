import { open } from 'file:///C:/Users/USER/Documents/Github/Shipped%20Projects/Godmarket/tools/playtest/browser.mjs';
const g = await open('laptop', { url: 'https://feedthesun.pages.dev/' }); console.log('the game opens:', await g.page.title(), 'problems:', g.errors); await g.browser.close(); process.exit(0);
