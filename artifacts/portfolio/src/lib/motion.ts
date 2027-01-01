import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ScrollSmoother } from "gsap/ScrollSmoother";

import { SplitText } from "gsap/SplitText";

gsap.registerPlugin(ScrollTrigger, ScrollSmoother, SplitText);
// Keep the logo film on elapsed time, including during slow frames.
gsap.ticker.lagSmoothing(0);

// Mobile browser chrome changes viewport height during a swipe. Recalculating
// every trigger then resets scrubbed poses mid-gesture; real width/orientation
// changes and content resizes still refresh normally. usePortfolioScroll measures
// after loading, so ScrollTrigger does not have to do that a second time.
ScrollTrigger.config({ ignoreMobileResize: true, autoRefreshEvents: "visibilitychange,resize" });

export { gsap, ScrollTrigger, ScrollSmoother, SplitText };
