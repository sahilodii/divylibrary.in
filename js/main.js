// Application entry point.
//
// Every module below is a leaf or depends only on modules imported above it.
// The order is the original script order: catalogue first (everything reads the
// rendered cards), then its UI, then the account and payment features.
import { initTheme } from "./core/theme.js";
import { initCatalogue } from "./core/catalogue.js";
import { initFavoritesUI } from "./core/favorites-ui.js";
import { initSearchFilters } from "./core/search-filters.js";
import { initSort } from "./core/sort.js";
import { initCarousel } from "./core/carousel.js";
import { initRecent } from "./core/recent.js";
import { initUi } from "./core/ui.js";
import { initDeepLinks } from "./core/deep-links.js";
import { initAuth } from "./features/auth/index.js";
import { initPayments } from "./features/payments/index.js";

initTheme();
initCatalogue();
initFavoritesUI();
initSearchFilters();
initSort();
initCarousel();
initRecent();
initUi();
initDeepLinks();
initAuth();
initPayments();
