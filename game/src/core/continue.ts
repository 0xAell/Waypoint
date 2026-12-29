// Run before the settings and control singletons read their preferences.
import {continueJourney} from './archive';
try {
  if (localStorage.length) continueJourney(localStorage);
} catch {
  // The normal readers will use their in-memory defaults in a restricted tab.
}
