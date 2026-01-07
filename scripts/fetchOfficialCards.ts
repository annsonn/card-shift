/**
 * SCRIPTS/FETCHOFFICIALCARDS.TS
 * 
 * A functional crawler for the official One Piece Card Game website.
 * Usage: npx ts-node scripts/fetchOfficialCards.ts
 * 
 * Note: This script requires internet access and a Node environment.
 * It will generate the src/data/sets.official.ts and src/data/cards.official.ts files.
 */

// We use native fetch (available in Node 18+)
declare var require: any;
declare var __dirname: string;

const fs = require('fs');
const path = require('path');

const BASE_URL = 'https://en.onepiece-cardgame.com/cardlist/';
const OUTPUT_DIR = path.join(__dirname, '../src/data');

// Regex patterns to extract data from HTML string
// This is fragile but works for simple static sites without adding heavy dependencies like Puppeteer
const CARD_REGEX = /<div class="modalCol">[\s\S]*?<div class="infoCol">[\s\S]*?<div class="colLeft">[\s\S]*?<img src="([^"]+)"[\s\S]*?<div class="colRight">[\s\S]*?<div class="cardName">([^<]+)<\/div>[\s\S]*?<div class="cardNumber">([^<]+)<\/div>[\s\S]*?<div class="rarity">([^<]+)<\/div>[\s\S]*?<div class="cardType">([^<]+)<\/div>[\s\S]*?<div class="color">([^<]+)<\/div>/g;
const SET_OPTION_REGEX = /<option value="(\d+)">([^<]+)<\/option>/g;

interface FetchedCard {
  id: string;
  name: string;
  type: string;
  rarity: string;
  colors: string[];
  setId: string;
  setName: string;
  imageUrl: string;
}

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

async function main() {
  console.log("🌊 Starting One Piece Card Game Crawler...");
  
  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }

  // 1. Fetch the main card list page to get the Series IDs
  console.log(`fetching ${BASE_URL}...`);
  const mainPageRes = await fetch(BASE_URL);
  const mainPageHtml = await mainPageRes.text();

  // Extract Series Options
  const seriesMap = new Map<string, string>(); // seriesId -> seriesName
  let match;
  while ((match = SET_OPTION_REGEX.exec(mainPageHtml)) !== null) {
    // Official site series IDs are internal numbers (e.g. 520001)
    // We map them to the displayed text e.g. "OP01 - Romance Dawn"
    seriesMap.set(match[1], match[2]);
  }

  const allCards: FetchedCard[] = [];
  const processedSets: any[] = [];

  // 2. Iterate through each series
  for (const [internalId, rawName] of seriesMap.entries()) {
    console.log(`Processing Series: ${rawName}...`);
    
    // Parse the Set ID (e.g. OP01) from the raw name
    // Format is usually "OP-01 ROMANCE DAWN" or "STARTER DECK -Straw Hat Crew- [ST-01]"
    let setId = '';
    let setName = rawName;
    let type: 'BOOSTER' | 'STARTER' = 'BOOSTER';

    if (rawName.includes('[')) {
        // Starter format
        const idMatch = rawName.match(/\[([A-Z0-9-]+)\]/);
        setId = idMatch ? idMatch[1].replace('-', '') : 'UNKNOWN';
        type = 'STARTER';
        setName = rawName.split('[')[0].replace('STARTER DECK', '').replace(/-/g, '').trim();
    } else {
        // Booster format: "OP-01 ROMANCE DAWN"
        const parts = rawName.split(' ');
        if (parts[0].includes('-')) {
             setId = parts[0].replace('-', '');
             setName = parts.slice(1).join(' ');
        } else {
             setId = parts[0]; // Fallback
        }
    }

    processedSets.push({ id: setId, name: setName, type });

    // Fetch the specific series page
    // ?series=569109
    const seriesUrl = `${BASE_URL}?series=${internalId}`;
    const seriesRes = await fetch(seriesUrl);
    const seriesHtml = await seriesRes.text();

    // Parse Cards
    // Reset regex index
    CARD_REGEX.lastIndex = 0;
    let cardMatch;
    let count = 0;
    while ((cardMatch = CARD_REGEX.exec(seriesHtml)) !== null) {
      const [_, imgPath, name, id, rarity, cType, colorStr] = cardMatch;
      
      const fullImgUrl = imgPath.startsWith('http') ? imgPath : `https://en.onepiece-cardgame.com${imgPath.replace('..', '')}`;
      const cleanColors = colorStr.split('/').map(c => c.trim());

      allCards.push({
        id: id.trim(),
        name: name.trim(),
        type: cType.trim(),
        rarity: rarity.trim(),
        colors: cleanColors,
        setId: setId,
        setName: setName,
        imageUrl: fullImgUrl
      });
      count++;
    }
    console.log(`   -> Found ${count} cards.`);
    await sleep(500); // Politeness delay
  }

  // 3. Write Output
  console.log(`Writing ${processedSets.length} sets and ${allCards.length} cards...`);

  const setsTs = `import { CardSet } from '../types';

export const sets: CardSet[] = ${JSON.stringify(processedSets, null, 2)};`;

  const cardsTs = `import { Card } from '../types';

export const cards: Card[] = ${JSON.stringify(allCards, null, 2)};`;

  fs.writeFileSync(path.join(OUTPUT_DIR, 'sets.official.ts'), setsTs);
  fs.writeFileSync(path.join(OUTPUT_DIR, 'cards.official.ts'), cardsTs);
  
  console.log("Done! ✅");
}

main().catch(console.error);
