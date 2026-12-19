import {editionArt} from './wardrobe-guides.js';
import {regionalArt} from './regional-editions.js';
import {homeWaveArt} from './home-wave2.js';
import {trailHomeArt} from './home-wave3.js';
import {eveningHomeArt} from './home-wave4.js';
import {travelFixtureArt} from './travel-fixtures.js';

// Both the illustrated cabinet and the room render the same source cell.
// An addressable sheet is fetched only when at least one cell is visible.
export const collectionSheets={...editionArt,...regionalArt,...homeWaveArt,...trailHomeArt,...eveningHomeArt,...travelFixtureArt};
export function collectionSheetMarkup(sheet,cell){
  const frames=collectionSheets[sheet];
  if(!frames?.[cell])return '';
  const rows=Math.ceil(frames.length/4);
  return `<span class="collection-tile packed-collection rows-${rows} column-${cell%4} row-${Math.floor(cell/4)}" aria-hidden="true"><img src="./assets/catalog/${sheet}.webp" alt="" loading="lazy" decoding="async"></span>`;
}
