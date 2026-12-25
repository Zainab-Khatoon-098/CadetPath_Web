import { createContext, Fragment, useContext, useEffect, useRef, useState } from "react";
import { Link, NavLink, Navigate, Route, Routes, useLocation, useNavigate, useParams } from "react-router-dom";
import homeData from "./data/home.json";
import entriesData from "./data/entries.json";
import coursesData from "./data/courses.json";
import scheduleData from "./data/schedule.json";
import mockTestsData from "./data/mockTests.json";
import studyData from "./data/studyResources.json";
import contactData from "./data/contactFaq.json";
import successStoriesData from "./data/successStories.json";

const STORAGE_KEYS = {
  users: "cadetpath.users",
  currentUser: "cadetpath.currentUser",
  application: "cadetpath.application",
  payment: "cadetpath.payment",
  testResults: "cadetpath.testResults",
  settings: "cadetpath.settings",
  admissionDraft: "cadetpath.admissionDraft",
  contactMessages: "cadetpath.contactMessages",
  contactMessageSequence: "cadetpath.contactMessageSequence",
  classAttendance: "cadetpath.classAttendance",
};

const DEFAULT_SETTINGS = {
  theme: "light",
  textSize: "normal",
  language: "en",
  favoriteCourseIds: [],
  recentCourseIds: [],
};
const SettingsContext = createContext(null);

function readStoredJson(key) {
  try {
    const rawValue = window.localStorage.getItem(key);
    return { value: rawValue === null ? null : JSON.parse(rawValue), error: "" };
  } catch (error) {
    console.error(`Unable to read ${key} from localStorage.`, error);
    return { value: null, error: "Saved information could not be read from this browser." };
  }
}

function writeStoredJson(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new Event("cadetpath-storage-change"));
    return "";
  } catch (error) {
    console.error(`Unable to write ${key} to localStorage.`, error);
    return "Your information could not be saved in this browser. Check that browser storage is available and try again.";
  }
}

function userStorageKey(key, email) {
  return `${key}.${encodeURIComponent(email.trim().toLowerCase())}`;
}

function readCurrentUser() {
  const result = readStoredJson(STORAGE_KEYS.currentUser);
  if (result.error || result.value === null) return null;
  if (typeof result.value !== "object"
    || typeof result.value.name !== "string"
    || !result.value.name.trim()
    || typeof result.value.email !== "string"
    || !result.value.email.trim()) {
    console.error("The saved CadetPath user record is invalid.");
    return null;
  }
  return result.value;
}

function readSettings() {
  const result = readStoredJson(STORAGE_KEYS.settings);
  if (result.error) return { value: DEFAULT_SETTINGS, error: result.error };
  if (result.value === null) return { value: DEFAULT_SETTINGS, error: "" };
  const settings = result.value;
  const valid = settings
    && typeof settings === "object"
    && ["light", "dark", "high-contrast"].includes(settings.theme)
    && ["normal", "large", "extra-large"].includes(settings.textSize)
    && ["en", "ur"].includes(settings.language)
    && Array.isArray(settings.favoriteCourseIds)
    && settings.favoriteCourseIds.every((id) => typeof id === "string")
    && Array.isArray(settings.recentCourseIds)
    && settings.recentCourseIds.every((id) => typeof id === "string");
  if (!valid) {
    console.error("The saved CadetPath settings are invalid.");
    return { value: DEFAULT_SETTINGS, error: "Saved settings are invalid. Reset them to continue." };
  }
  return { value: { ...DEFAULT_SETTINGS, ...settings }, error: "" };
}

function useAppSettings() {
  const settingsContext = useContext(SettingsContext);
  if (!settingsContext) throw new Error("App settings must be used inside SettingsContext.");
  return settingsContext;
}

function ArrowIcon({ diagonal = false }) {
  return <span aria-hidden="true" className="arrow-icon">{diagonal ? "↗" : "→"}</span>;
}

function Brand({ light = false }) {
  return (
    <Link className={`brand${light ? " brand-light" : ""}`} to="/" aria-label="CadetPath home">
      <span className="brand-wording">
        <strong>CadetPath</strong>
        <small>Shaheen Forces Prep Academy</small>
      </span>
    </Link>
  );
}

function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState(readCurrentUser);
  const [logoutError, setLogoutError] = useState("");
  const { settings } = useAppSettings();
  const navigate = useNavigate();
  const menuButtonRef = useRef(null);
  const isUrdu = settings.language === "ur";

  useEffect(() => {
    const refreshUser = () => setCurrentUser(readCurrentUser());
    window.addEventListener("cadetpath-storage-change", refreshUser);
    window.addEventListener("storage", refreshUser);
    return () => {
      window.removeEventListener("cadetpath-storage-change", refreshUser);
      window.removeEventListener("storage", refreshUser);
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return undefined;
    function closeOnEscape(event) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    }
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [menuOpen]);

  function logOut() {
    const error = writeStoredJson(STORAGE_KEYS.currentUser, null);
    if (error) {
      setLogoutError(error);
      return;
    }
    setCurrentUser(null);
    setMenuOpen(false);
    navigate("/login", { state: { successMessage: isUrdu ? "آپ لاگ آؤٹ ہو گئے ہیں۔" : "You have logged out." } });
  }

  return (
    <>
      <header className="site-header">
        <div className="header-inner">
          <Brand />
          <button
            ref={menuButtonRef}
            className="menu-toggle"
            type="button"
            aria-label={menuOpen ? (isUrdu ? "مینو بند کریں" : "Close navigation") : (isUrdu ? "مینو کھولیں" : "Open navigation")}
            aria-expanded={menuOpen}
            aria-controls="primary-navigation"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <span /><span />
          </button>
          <nav id="primary-navigation" dir={isUrdu ? "rtl" : "ltr"} lang={isUrdu ? "ur" : "en"} className={`main-nav${menuOpen ? " is-open" : ""}`} aria-label={isUrdu ? "مرکزی نیویگیشن" : "Main navigation"}>
            <NavLink end to="/" onClick={() => setMenuOpen(false)}>{isUrdu ? "صفحہ اول" : "Home"}</NavLink>
            <NavLink to="/branches" onClick={() => setMenuOpen(false)}>{isUrdu ? "ہمارے بارے میں" : "About"}</NavLink>
            <NavLink to="/courses" onClick={() => setMenuOpen(false)}>{isUrdu ? "کورسز" : "Courses"}</NavLink>
            <Link to="/#success-stories" onClick={() => setMenuOpen(false)}>{isUrdu ? "کامیابی کی کہانیاں" : "Success Stories"}</Link>
            <NavLink to="/contact-faq" onClick={() => setMenuOpen(false)}>{isUrdu ? "رابطہ" : "Contact"}</NavLink>
            {currentUser
              ? <NavLink className="mobile-account-link" to="/dashboard" onClick={() => setMenuOpen(false)}>{currentUser.name}</NavLink>
              : <><NavLink className="mobile-account-link" to="/login" onClick={() => setMenuOpen(false)}>{isUrdu ? "لاگ اِن" : "Log in"}</NavLink><NavLink className="mobile-signup-link" to="/signup" onClick={() => setMenuOpen(false)}>Sign up</NavLink></>}
            {currentUser && <button className="header-logout" type="button" onClick={logOut}>{isUrdu ? "لاگ آؤٹ" : "Log out"}</button>}
          </nav>
          <div className="header-actions">
            <Link className="settings-icon-link" to="/settings" aria-label={isUrdu ? "ترتیبات" : "Settings"} title={isUrdu ? "ترتیبات" : "Settings"}>
              <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 8.2a3.8 3.8 0 1 0 0 7.6 3.8 3.8 0 0 0 0-7.6Zm9 4.9v-2.2l-2.3-.7a7.1 7.1 0 0 0-.7-1.6l1.2-2-1.6-1.6-2 1.2a7.1 7.1 0 0 0-1.6-.7L13.3 3h-2.2l-.7 2.3a7.1 7.1 0 0 0-1.6.7l-2-1.2-1.6 1.6 1.2 2a7.1 7.1 0 0 0-.7 1.6l-2.3.7v2.2l2.3.7a7.1 7.1 0 0 0 .7 1.6l-1.2 2 1.6 1.6 2-1.2a7.1 7.1 0 0 0 1.6.7l.7 2.3h2.2l.7-2.3a7.1 7.1 0 0 0 1.6-.7l2 1.2 1.6-1.6-1.2-2a7.1 7.1 0 0 0 .7-1.6L21 13.1Z" /></svg>
            </Link>
            {currentUser
              ? <><Link className="account-name" to="/dashboard">{currentUser.name}</Link><button className="header-logout desktop-logout" type="button" onClick={logOut}>{isUrdu ? "لاگ آؤٹ" : "Log out"}</button></>
              : <><NavLink className="login-link" to="/login">{isUrdu ? "لاگ اِن" : "Log in"}</NavLink><NavLink className="signup-link" to="/signup">Sign up</NavLink></>}
            <Link className="button button-green button-small" to="/admission" aria-label={isUrdu ? "داخلے کے لیے درخواست دیں" : "Apply now"}>
              <span className="apply-button-label">{isUrdu ? "درخواست دیں" : "Apply now"}</span>
              <span className="apply-button-compact" aria-hidden="true">{isUrdu ? "درخواست" : "Apply"}</span>
            </Link>
          </div>
        </div>
      </header>
      {logoutError && <p className="header-error" role="alert">{logoutError}</p>}
    </>
  );
}

function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-main">
        <div className="footer-brand">
          <Brand light />
          <p>Helping ambitious students take their next step toward a future in service.</p>
        </div>
        <div className="footer-column">
          <h3>Explore</h3>
          <Link to="/branches">Our academy</Link>
          <Link to="/courses">Preparation courses</Link>
          <Link to="/admission">Admissions</Link>
          <Link to="/payment">Fee payment</Link>
          <Link to="/receipt">Payment receipt</Link>
          <Link to="/settings">Settings</Link>
        </div>
        <div className="footer-column">
          <h3>Student resources</h3>
          <Link to="/dashboard">Student portal</Link>
          <Link to="/schedule">Class schedule</Link>
          <Link to="/study-material-instructors">Study material</Link>
        </div>
        <div className="footer-contact">
          <h3>Let’s talk</h3>
          <Link to="/contact-faq">Contact &amp; FAQ</Link>
          <a href={`tel:${contactData.contact.phone.replace(/[^\d+]/g, "")}`}>{contactData.contact.phone}</a>
          <a href="mailto:admissions@cadetpath.pk">admissions@cadetpath.pk</a>
          <a href="mailto:support@cadetpath.pk">support@cadetpath.pk</a>
          <p>Mon–Sat, 9:00 am–6:00 pm</p>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© 2025 CadetPath. All rights reserved.</span>
        <span>Shaheen Forces Prep Academy · Karachi, Pakistan</span>
      </div>
      <p className="footer-project-note">Student project. Not affiliated with any armed force.</p>
    </footer>
  );
}

function SectionHeading({ eyebrow, title, text, link, to }) {
  return (
    <div className="section-heading">
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h2>{title}</h2>
        {text && <p>{text}</p>}
      </div>
      {link && <Link className="text-link" to={to}>{link} <ArrowIcon /></Link>}
    </div>
  );
}

function Hero() {
  const [videoFailed, setVideoFailed] = useState(false);

  return (
    <section className="hero" aria-label="CadetPath introduction">
      <div className="hero-copy">
        <h1>Prepare for your future in the Armed Forces.</h1>
        <p className="hero-description">Build your confidence with focused preparation, expert guidance and a clear plan for what comes next.</p>
        <div className="hero-actions">
          <Link className="button button-secondary" to="/admission">Start your journey <ArrowIcon /></Link>
          <Link className="button button-secondary hero-courses-button" to="/courses">Explore courses</Link>
        </div>
      </div>
      <div className="hero-visual">
        {videoFailed ? (
          <div className="hero-video-fallback">Welcome to Shaheen Forces Prep Academy</div>
        ) : (
          <video
            className="hero-video"
            src="/videos/welcome.mp4"
            controls
            preload="metadata"
            playsInline
            onError={() => setVideoFailed(true)}
            aria-label="Welcome to Shaheen Forces Prep Academy"
          />
        )}
      </div>
    </section>
  );
}

function Stats() {
  return (
    <section className="stats-strip" aria-label="Academy overview">
      <div className="stats-intro">Practice with<br /><em>purpose.</em></div>
      {homeData.stats.map((stat, index) => (
        <div className="stat" key={stat.label}><strong>{stat.value}</strong><span>{stat.label}</span></div>
      ))}
    </section>
  );
}

function Branches() {
  return (
    <section className="section branches-section" id="academy">
      <SectionHeading
        eyebrow="THREE PATHS. ONE PURPOSE."
        title={<>Find your <em>calling.</em></>}
        text="Explore preparation pathways for the Army, Navy and Air Force."
        link="Discover our branches"
        to="/branches"
      />
      <div className="branch-grid">
        {homeData.branches.map((branch) => (
          <Link
            className={`branch-card branch-${branch.tone}`}
            to="/branches"
            key={branch.name}
            style={{ "--branch-image": `url("/images/${branch.tone === "air" ? "airforce" : branch.tone}.jpg")` }}
          >
            <div className="branch-card-content">
              <h3>{branch.name}</h3>
              <p>{branch.description}</p>
              <span className="branch-explore">Explore <ArrowIcon diagonal /></span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

function Courses() {
  return (
    <section className="section courses-section" id="courses">
      <SectionHeading
        eyebrow="PREPARATION WITH PURPOSE"
        title={<>The right prep for<br /><em>what comes next.</em></>}
        text="Focused courses to help you prepare for your next step."
        link="View all courses"
        to="/courses"
      />
      <div className="course-grid">
        {homeData.courses.map((course) => {
          const details = coursesData.find((item) => item.title === course.title);
          if (!details) return null;
          return (
            <article className="course-card" key={course.title}>
              <span className={`course-category force-badge force-${details.force.toLowerCase().replace(" ", "-")}`}>{details.force}</span>
              <h3>{details.title}</h3>
              <div className="course-card-meta"><span>{details.duration}</span><strong>PKR {details.fee.toLocaleString("en-PK")}</strong></div>
              <Link className="button button-secondary" to={`/courses/${details.id}`}>View details</Link>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function SuccessStories() {
  const [force, setForce] = useState("All forces");
  const visibleStories = successStoriesData.filter((story) => force === "All forces" || story.force === force);
  const [storyIndex, setStoryIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [hasFocus, setHasFocus] = useState(false);
  const activeIndex = visibleStories.length ? storyIndex % visibleStories.length : 0;
  const activeStory = visibleStories[activeIndex];

  useEffect(() => {
    setStoryIndex(0);
  }, [force]);

  useEffect(() => {
    if (isHovered || hasFocus || visibleStories.length < 2) return undefined;
    const intervalId = window.setInterval(() => {
      setStoryIndex((current) => (current + 1) % visibleStories.length);
    }, 6500);
    return () => window.clearInterval(intervalId);
  }, [isHovered, hasFocus, visibleStories.length, force]);

  function showStory(index) {
    setStoryIndex((index + visibleStories.length) % visibleStories.length);
  }

  function handleCarouselKeyDown(event) {
    if (event.target instanceof HTMLElement && ["SELECT", "INPUT", "TEXTAREA"].includes(event.target.tagName)) return;
    if (event.key === "ArrowRight") {
      event.preventDefault();
      showStory(activeIndex + 1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      showStory(activeIndex - 1);
    }
  }

  function resumeAutoplay(event) {
    if (!event.currentTarget.contains(event.relatedTarget)) setHasFocus(false);
  }

  return (
    <section
      className="stories-section"
      id="success-stories"
      tabIndex="0"
      onKeyDown={handleCarouselKeyDown}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocus={() => setHasFocus(true)}
      onBlur={resumeAutoplay}
      aria-label="Success stories carousel"
    >
      <div className="stories-inner">
        <div className="stories-heading">
          <span className="eyebrow eyebrow-light">SUCCESS STORIES</span>
          <h2>Every learner has a story.</h2>
          <p>Meet students building confidence and preparing for their next step.</p>
          <div className="story-force-filter" role="group" aria-label="Filter stories by force">
            {["All forces", "Army", "Navy", "Air Force"].map((item) => (
              <button
                className={force === item ? "is-selected" : ""}
                type="button"
                key={item}
                aria-pressed={force === item}
                onClick={() => setForce(item)}
              >
                {item}
              </button>
            ))}
          </div>
        </div>
        <div className="story-carousel" aria-live="polite" aria-atomic="true">
          {activeStory && (
            <article className="testimonial story-card" key={activeStory.name}>
              <div className="story-person">
                <span className="story-avatar" style={{ backgroundColor: activeStory.avatarColor }} aria-hidden="true">{activeStory.name.split(/\s+/).map((part) => part[0]).join("")}</span>
                <div className="story-meta">
                  <h3>{activeStory.name}</h3>
                  <p>{activeStory.city} · {activeStory.force}</p>
                  <span className="story-entry-badge">{activeStory.entryBadge}</span>
                </div>
              </div>
              <p className="story-stage">{activeStory.stageCleared}</p>
              <p className="story-result-date">Result: {activeStory.resultDate}</p>
              <div className="story-stars" role="img" aria-label="5 out of 5 stars">★★★★★</div>
              <blockquote className="story-quote">“{activeStory.quote}”</blockquote>
              <div className="story-controls">
                <button className="story-arrow" type="button" onClick={() => showStory(activeIndex - 1)} aria-label="Previous story">←</button>
                <div className="story-dots" aria-label="Choose a story">
                  {visibleStories.map((item, index) => (
                    <button
                      key={item.name}
                      className={index === activeIndex ? "is-active" : ""}
                      type="button"
                      onClick={() => showStory(index)}
                      aria-label={`Show story ${index + 1}: ${item.name}`}
                      aria-current={index === activeIndex ? "true" : undefined}
                    />
                  ))}
                </div>
                <button className="story-arrow" type="button" onClick={() => showStory(activeIndex + 1)} aria-label="Next story">→</button>
              </div>
            </article>
          )}
        </div>
      </div>
    </section>
  );
}

function CallToAction() {
  const { settings } = useAppSettings();
  const isUrdu = settings.language === "ur";
  return (
    <section className="cta-section">
      <div className="cta-spark" aria-hidden="true">✳</div>
      <div><span className="eyebrow">{isUrdu ? "آپ کا اگلا قدم" : "YOUR NEXT CHAPTER STARTS WITH A CHOICE"}</span><h2>{isUrdu ? <>پہلا قدم اٹھانے کے لیے <em>تیار ہیں؟</em></> : <>Ready to take the <em>first step?</em></>}</h2><p>{isUrdu ? "داخلہ فارم اور تیاری کے وسائل دیکھیں۔" : "Explore admissions and preparation resources."}</p></div>
      <Link className="button button-light" to="/admission">{isUrdu ? "داخلہ فارم" : "Open admission form"} <ArrowIcon /></Link>
    </section>
  );
}

function HomePage() {
  const { settings } = useAppSettings();
  const isUrdu = settings.language === "ur";
  return <main className="home-page" dir={isUrdu ? "rtl" : "ltr"} lang={isUrdu ? "ur" : "en"}><Hero /><Stats /><Branches /><Courses /><SuccessStories /><CallToAction /></main>;
}

const selectionStages = [
  { title: "Initial Test", description: "Computer-based intelligence, academic and aptitude assessments.", tip: "Practise timed questions and revise the subjects listed for your entry." },
  { title: "ISSB", description: "A multi-day assessment of potential, teamwork, communication and leadership.", tip: "Be sincere, listen carefully and express your ideas clearly in group tasks." },
  { title: "Medical", description: "A medical assessment checks fitness against the service's standards.", tip: "Bring the requested documents and follow official medical instructions." },
  { title: "Final Merit", description: "Final selection is made according to the service's merit and available seats.", tip: "Keep checking official updates and make sure your contact details are current." },
];

function BranchInfoPage() {
  const [activeBranch, setActiveBranch] = useState("Army");
  const entries = entriesData[activeBranch] || [];

  return (
    <main className="info-page branch-info-page">
      <div className="info-page-heading">
        <span className="eyebrow">KNOW YOUR ROUTE</span>
        <h1>Choose your <em>branch.</em></h1>
        <p>Explore the usual entry requirements and selection stages for each force.</p>
      </div>
      <div className="branch-tabs" role="tablist" aria-label="Select a force">
        {Object.keys(entriesData).map((branch) => (
          <button
            key={branch}
            id={`tab-${branch.toLowerCase().replace(" ", "-")}`}
            type="button"
            role="tab"
            aria-selected={activeBranch === branch}
            aria-controls="branch-panel"
            className={activeBranch === branch ? "is-active" : ""}
            onClick={() => setActiveBranch(branch)}
          >
            {branch}
          </button>
        ))}
      </div>
      <section className="branch-info-panel" id="branch-panel" role="tabpanel" aria-labelledby={`tab-${activeBranch.toLowerCase().replace(" ", "-")}`}>
        <div className="branch-entries">
          {entries.map((entry) => (
            <article className="branch-entry-card" key={entry.id}>
              <span className="eyebrow">{activeBranch.toUpperCase()} ENTRY</span>
              <h2>{entry.title}</h2>
              <p className="branch-entry-description">{entry.shortDescription}</p>
              <dl>
                <div><dt>Eligibility</dt><dd>{entry.eligibility}</dd></div>
                <div><dt>Age range</dt><dd>{entry.ageRange}</dd></div>
                <div><dt>Education requirement</dt><dd>{entry.educationRequirement}</dd></div>
              </dl>
              <Link className="button button-green" to="/courses" state={{ force: activeBranch, entryType: entry.title }}>View courses <ArrowIcon /></Link>
            </article>
          ))}
        </div>
        <div className="selection-journey">
          <span className="eyebrow">THE SELECTION JOURNEY</span>
          <h2>Four stages. <em>One goal.</em></h2>
          <ol className="stage-list">
            {selectionStages.map((stage, index) => (
              <li key={stage.title}>
                <span className="stage-number">0{index + 1}</span>
                <div><h3>{stage.title}</h3><p>{stage.description}</p><p className="stage-tip"><strong>Tip:</strong> {stage.tip}</p></div>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <p className="branch-sample-note">Entry requirements change; check the official websites of the Pakistan Army, Navy and PAF for current details.</p>
    </main>
  );
}

function CoursesPage() {
  const location = useLocation();
  const [search, setSearch] = useState("");
  const [force, setForce] = useState(location.state?.force || "All forces");
  const [entryType, setEntryType] = useState(location.state?.entryType || "All entry types");
  const [duration, setDuration] = useState("All durations");
  const entryTypes = [...new Set(coursesData
    .filter((course) => force === "All forces" || course.force === force)
    .map((course) => course.entryType))];
  const durations = [...new Set(coursesData.map((course) => course.duration))];
  const filteredCourses = coursesData.filter((course) => {
    const matchesSearch = `${course.title} ${course.force} ${course.entryType}`.toLowerCase().includes(search.trim().toLowerCase());
    return matchesSearch
      && (force === "All forces" || course.force === force)
      && (entryType === "All entry types" || course.entryType === entryType)
      && (duration === "All durations" || course.duration === duration);
  });

  return (
    <main className="info-page courses-page">
      <div className="info-page-heading">
        <span className="eyebrow">PREPARATION WITH PURPOSE</span>
        <h1>Find your <em>course.</em></h1>
        <p>Focused preparation for your next step, with guidance tailored to your chosen force.</p>
      </div>
      <div className="course-filters" aria-label="Filter courses">
        <label className="course-search">
          <span className="visually-hidden">Search courses</span>
          <span aria-hidden="true">⌕</span>
          <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search courses..." />
        </label>
        <label>
          <span className="visually-hidden">Filter by force</span>
          <select value={force} onChange={(event) => { setForce(event.target.value); setEntryType("All entry types"); }}>
            <option>All forces</option>
            {Object.keys(entriesData).map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
        <label>
          <span className="visually-hidden">Filter by entry type</span>
          <select value={entryType} onChange={(event) => setEntryType(event.target.value)}>
            <option>All entry types</option>
            {entryTypes.map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
        <label>
          <span className="visually-hidden">Filter by duration</span>
          <select value={duration} onChange={(event) => setDuration(event.target.value)}>
            <option>All durations</option>
            {durations.map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
      </div>
      {filteredCourses.length ? (
        <div className="catalog-grid">
          {filteredCourses.map((course) => (
            <article className="catalog-card" key={course.id}>
            <span className={`course-category force-badge force-${course.force.toLowerCase().replace(" ", "-")}`}>{course.force}</span>
              <h2>{course.title}</h2>
              <div className="catalog-card-meta"><span>{course.duration}</span><strong>PKR {course.fee.toLocaleString("en-PK")}</strong></div>
            <Link className="button button-green catalog-card-button" to={`/courses/${course.id}`}>View details</Link>
            </article>
          ))}
        </div>
      ) : (
        <div className="no-courses" role="status"><span aria-hidden="true">⌕</span><h2>No courses found</h2><p>Try changing your search or filters to see more options.</p></div>
      )}
    </main>
  );
}

function CourseDetailsPage() {
  const { courseId } = useParams();
  const course = coursesData.find((item) => item.id === courseId);
  const { recordRecentlyViewed } = useAppSettings();
  const entryRequirements = course
    ? (entriesData[course.force] || []).find((entry) => entry.title === course.entryType)
    : null;

  useEffect(() => {
    if (course) recordRecentlyViewed(course.id);
  }, [course?.id]);

  if (!course) return <NotFoundPage />;

  return (
    <main className="info-page course-details-page">
      <Link to="/courses" className="back-link">← All courses</Link>
      <div className="course-detail-layout">
        <div className="course-detail-copy">
          <span className="eyebrow">{course.force.toUpperCase()} · {course.entryType}</span>
          <h1>{course.title}</h1>
          <p className="course-detail-intro">{course.summary}</p>
          <section className="syllabus-section">
            <h2>What you’ll cover</h2>
            <ul>{course.syllabus.map((item) => <li key={item}>{item}</li>)}</ul>
          </section>
          {entryRequirements && (
            <section className="course-requirements">
              <h2>Entry requirements</h2>
              <dl>
                <div><dt>Eligibility</dt><dd>{entryRequirements.eligibility}</dd></div>
                <div><dt>Age range</dt><dd>{entryRequirements.ageRange}</dd></div>
                <div><dt>Education</dt><dd>{entryRequirements.educationRequirement}</dd></div>
              </dl>
            </section>
          )}
          <div className="instructor-card"><span className="instructor-avatar" aria-hidden="true">{course.instructor.split(" ").map((part) => part[0]).join("")}</span><div><span className="eyebrow">YOUR INSTRUCTOR</span><h2>{course.instructor}</h2><p>{course.instructorTitle}</p></div></div>
        </div>
        <aside className="course-detail-aside">
          <span className="eyebrow">COURSE OVERVIEW</span>
          <dl>
            <div><dt>Duration</dt><dd>{course.duration}</dd></div>
            <div><dt>Course fee</dt><dd>PKR {course.fee.toLocaleString("en-PK")}</dd></div>
            <div><dt>Force</dt><dd>{course.force}</dd></div>
            <div><dt>Entry type</dt><dd>{course.entryType}</dd></div>
          </dl>
          <Link className="button button-green" to="/admission" state={{ force: course.force, courseId: course.id }}>Apply now <ArrowIcon /></Link>
          <p>Our admissions team can help you with the next steps.</p>
        </aside>
      </div>
    </main>
  );
}

function FormField({ id, label, value, onChange, error, hint, type = "text", inputMode, maxLength, placeholder, autoComplete }) {
  const describedBy = [error ? `${id}-error` : "", hint ? `${id}-hint` : ""].filter(Boolean).join(" ") || undefined;
  return (
    <div className="form-field">
      <label htmlFor={id}>{label} <span aria-hidden="true">*</span></label>
      <input
        id={id}
        name={id}
        type={type}
        required
        value={value}
        onChange={onChange}
        inputMode={inputMode}
        maxLength={maxLength}
        placeholder={placeholder}
        autoComplete={autoComplete}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
      />
      {error && <p className="field-error" id={`${id}-error`} role="alert"><span aria-hidden="true">⚠ </span>{error}</p>}
      {hint && <p className="form-hint" id={`${id}-hint`}>{hint}</p>}
    </div>
  );
}

function FormSelect({ id, label, value, onChange, error, children }) {
  return (
    <div className="form-field">
      <label htmlFor={id}>{label} <span aria-hidden="true">*</span></label>
      <select
        id={id}
        name={id}
        required
        value={value}
        onChange={onChange}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
      >
        {children}
      </select>
      {error && <p className="field-error" id={`${id}-error`} role="alert"><span aria-hidden="true">⚠ </span>{error}</p>}
    </div>
  );
}

function SuccessMessage({ children }) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => setVisible(false), 6000);
    return () => window.clearTimeout(timeoutId);
  }, []);

  if (!visible) return null;
  return (
    <div className="toast-message" role="status" aria-live="polite">
      <span className="toast-icon" aria-hidden="true">✓</span>
      <p><strong>Success:</strong> {children}</p>
      <button type="button" aria-label="Dismiss success message" onClick={() => setVisible(false)}>×</button>
    </div>
  );
}

function ConfirmationDialog({ title, description, confirmLabel, onCancel, onConfirm }) {
  const dialogRef = useRef(null);
  const cancelRef = useRef(null);

  useEffect(() => {
    const previousFocus = document.activeElement;
    cancelRef.current?.focus();
    function handleKeyDown(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        onCancel();
      } else if (event.key === "Tab") {
        const focusable = [...(dialogRef.current?.querySelectorAll("button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled)") || [])];
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      previousFocus?.focus?.();
    };
  }, [onCancel]);

  return (
    <div className="confirmation-backdrop">
      <section ref={dialogRef} className="confirmation-dialog" role="alertdialog" aria-modal="true" aria-labelledby="confirmation-title" aria-describedby="confirmation-description">
        <h2 id="confirmation-title">{title}</h2>
        <p id="confirmation-description">{description}</p>
        <div className="confirmation-actions">
          <button ref={cancelRef} className="button button-secondary" type="button" onClick={onCancel}>Cancel</button>
          <button className="button button-green" type="button" onClick={onConfirm}>{confirmLabel}</button>
        </div>
      </section>
    </div>
  );
}

function SignUpPage() {
  const navigate = useNavigate();
  const [values, setValues] = useState({ name: "", email: "", phone: "", password: "", confirmPassword: "" });
  const [errors, setErrors] = useState({});
  const [storageError, setStorageError] = useState("");

  function updateField(event) {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: "", ...(name === "password" ? { confirmPassword: "" } : {}) }));
    setStorageError("");
  }

  function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = {};
    if (!values.name.trim()) nextErrors.name = "Enter your full name.";
    if (!values.email.trim()) nextErrors.email = "Enter your email address.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) nextErrors.email = "Enter a valid email address.";
    if (!values.phone.trim()) nextErrors.phone = "Enter your phone number.";
    else if (!/^\d{11}$/.test(values.phone.trim())) nextErrors.phone = "Enter an 11-digit phone number.";
    if (!values.password) nextErrors.password = "Create a password.";
    if (!values.confirmPassword) nextErrors.confirmPassword = "Confirm your password.";
    else if (values.password !== values.confirmPassword) nextErrors.confirmPassword = "Passwords do not match.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    const savedUsers = readStoredJson(STORAGE_KEYS.users);
    if (savedUsers.error) {
      setStorageError(savedUsers.error);
      return;
    }
    if (savedUsers.value !== null && !Array.isArray(savedUsers.value)) {
      console.error("The saved CadetPath user list is invalid.");
      setStorageError("Saved account information is invalid. Clear this browser's CadetPath data and try again.");
      return;
    }
    const users = savedUsers.value || [];
    const newUser = {
      name: values.name.trim(),
      email: values.email.trim().toLowerCase(),
      phone: values.phone.trim(),
      password: values.password,
    };
    const existingUser = users.find((user) => user && typeof user.email === "string" && user.email.toLowerCase() === newUser.email);
    if (existingUser) {
      setErrors((current) => ({ ...current, email: "An account with this email already exists. Log in instead." }));
      return;
    }
    const updatedUsers = [...users, newUser];
    const saveError = writeStoredJson(STORAGE_KEYS.users, updatedUsers);
    if (saveError) {
      setStorageError(saveError);
      return;
    }
    navigate("/login", { state: { successMessage: "Your account is ready. You can now log in." } });
  }

  return (
    <main className="form-page">
      <section className="form-card auth-card">
        <div className="form-heading">
          <span className="eyebrow">START YOUR JOURNEY</span>
          <h1>Create your <em>account.</em></h1>
          <p>Enter your details to get started with CadetPath.</p>
        </div>
        <form noValidate onSubmit={handleSubmit}>
          <div className="form-grid">
            <FormField id="name" label="Full name" value={values.name} onChange={updateField} error={errors.name} autoComplete="name" placeholder="Your full name" />
            <FormField id="email" label="Email address" type="email" value={values.email} onChange={updateField} error={errors.email} autoComplete="email" placeholder="you@example.com" />
            <FormField id="phone" label="Phone number" type="tel" inputMode="numeric" maxLength={11} value={values.phone} onChange={updateField} error={errors.phone} autoComplete="tel" placeholder="11-digit phone number" />
            <FormField id="password" label="Password" type="password" value={values.password} onChange={updateField} error={errors.password} autoComplete="new-password" placeholder="Create a password" />
            <FormField id="confirmPassword" label="Confirm password" type="password" value={values.confirmPassword} onChange={updateField} error={errors.confirmPassword} autoComplete="new-password" placeholder="Enter your password again" />
          </div>
          {storageError && <p className="field-error form-storage-error" role="alert">{storageError}</p>}
          <button className="button button-green form-submit" type="submit">Create account <ArrowIcon /></button>
        </form>
        <p className="form-switch">Already have an account? <Link to="/login">Log in</Link></p>
      </section>
    </main>
  );
}

function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [values, setValues] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [storageError, setStorageError] = useState("");
  const [authError, setAuthError] = useState("");

  function updateField(event) {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: "" }));
    setStorageError("");
    setAuthError("");
  }

  function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = {};
    if (!values.email.trim()) nextErrors.email = "Enter your email address.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) nextErrors.email = "Enter a valid email address.";
    if (!values.password) nextErrors.password = "Enter your password.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    const savedUsers = readStoredJson(STORAGE_KEYS.users);
    if (savedUsers.error) {
      setStorageError(savedUsers.error);
      return;
    }
    if (savedUsers.value !== null && !Array.isArray(savedUsers.value)) {
      console.error("The saved CadetPath user list is invalid.");
      setStorageError("Saved account information is invalid. Clear this browser's CadetPath data and try again.");
      return;
    }
    const email = values.email.trim().toLowerCase();
    const registeredUser = (savedUsers.value || []).find((user) => (
      user && typeof user.email === "string" && user.email.toLowerCase() === email.toLowerCase()
    ));
    if (!registeredUser) {
      setAuthError("We couldn't find an account with that email. Please sign up.");
      return;
    }
    if (typeof registeredUser.password !== "string" || registeredUser.password !== values.password) {
      setAuthError("Email or password is incorrect");
      return;
    }
    const currentUser = { name: registeredUser.name, email, phone: registeredUser.phone };
    const saveError = writeStoredJson(STORAGE_KEYS.currentUser, currentUser);
    if (saveError) {
      setStorageError(saveError);
      return;
    }
    navigate(location.state?.from?.pathname || "/dashboard", { replace: true, state: { successMessage: `Welcome back, ${currentUser.name}.` } });
  }

  return (
    <main className="form-page">
      <section className="form-card auth-card login-card">
        <div className="form-heading">
          <span className="eyebrow">WELCOME BACK</span>
          <h1>Log in to <em>CadetPath.</em></h1>
          <p>Pick up where your preparation journey left off.</p>
        </div>
        {location.state?.successMessage && <SuccessMessage>{location.state.successMessage}</SuccessMessage>}
        <form noValidate onSubmit={handleSubmit}>
          <div className="form-grid single-column">
            <FormField id="email" label="Email address" type="email" value={values.email} onChange={updateField} error={errors.email} autoComplete="email" placeholder="you@example.com" />
            <FormField id="password" label="Password" type={showPassword ? "text" : "password"} value={values.password} onChange={updateField} error={errors.password} autoComplete="current-password" placeholder="Your password" />
          </div>
          <label className="show-password"><input type="checkbox" checked={showPassword} onChange={(event) => setShowPassword(event.target.checked)} /> <span>Show password</span></label>
          {storageError && <p className="field-error form-storage-error" role="alert">{storageError}</p>}
          {authError && <p className="field-error form-storage-error" role="alert">{authError}{authError.includes("sign up") && <> <Link to="/signup">Sign up</Link></>}</p>}
          <button className="button button-green form-submit" type="submit">Log in <ArrowIcon /></button>
        </form>
        <p className="form-switch">New to CadetPath? <Link to="/signup">Create an account</Link></p>
      </section>
    </main>
  );
}

const admissionSteps = [
  { title: "Personal Info", fields: ["name", "cnic", "dateOfBirth", "city"] },
  { title: "Education", fields: ["degree", "marks", "institute"] },
  { title: "Course Choice", fields: ["force", "entryType", "courseId"] },
  { title: "Review and Submit", fields: [] },
];

const admissionFieldLabels = {
  name: "Full name",
  cnic: "CNIC",
  dateOfBirth: "Date of birth",
  city: "City",
  degree: "Last degree",
  marks: "Marks (%)",
  institute: "Institute",
  force: "Force",
  entryType: "Entry type",
  courseId: "Course",
};

function readAdmissionDraft(email) {
  const result = readStoredJson(userStorageKey(STORAGE_KEYS.admissionDraft, email));
  if (result.error) return { value: null, error: result.error };
  if (result.value === null) return { value: null, error: "" };
  const draft = result.value;
  const valid = draft
    && typeof draft === "object"
    && Number.isInteger(draft.step)
    && draft.step >= 0
    && draft.step < admissionSteps.length
    && draft.values
    && typeof draft.values === "object"
    && ["name", "cnic", "dateOfBirth", "city", "degree", "marks", "institute", "force", "entryType", "courseId"]
      .every((field) => typeof draft.values[field] === "string");
  if (!valid) {
    console.error("The saved CadetPath admission draft is invalid.");
    return { value: null, error: "Saved admission progress is invalid. Your new entries can still be saved." };
  }
  return { value: draft, error: "" };
}

function AdmissionPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const currentUser = readCurrentUser();
  const [draftInfo] = useState(() => readAdmissionDraft(currentUser.email));
  const [step, setStep] = useState(draftInfo.value?.step || 0);
  const [values, setValues] = useState(() => {
    const preselectedCourse = coursesData.find((course) => course.id === location.state?.courseId);
    return {
      name: "", cnic: "", dateOfBirth: "", city: "",
      degree: "", marks: "", institute: "",
      force: preselectedCourse?.force || location.state?.force || "",
      entryType: preselectedCourse?.entryType || location.state?.entryType || "",
      courseId: preselectedCourse?.id || "",
      ...draftInfo.value?.values,
      ...(preselectedCourse ? { force: preselectedCourse.force, entryType: preselectedCourse.entryType, courseId: preselectedCourse.id } : {}),
      ...(!preselectedCourse && location.state?.force ? { force: location.state.force } : {}),
      ...(!preselectedCourse && location.state?.entryType ? { entryType: location.state.entryType } : {}),
    };
  });
  const [errors, setErrors] = useState({});
  const [draftReadError, setDraftReadError] = useState(draftInfo.error);
  const [storageError, setStorageError] = useState("");

  useEffect(() => {
    if (draftReadError) return;
    const error = writeStoredJson(userStorageKey(STORAGE_KEYS.admissionDraft, currentUser.email), { values, step });
    if (error) setStorageError(error);
  }, [values, step, draftReadError]);
  const availableEntryTypes = entriesData[values.force] || [];
  const availableCourses = coursesData.filter((course) => course.force === values.force && course.entryType === values.entryType);
  const selectedCourse = coursesData.find((course) => course.id === values.courseId);

  function updateField(event) {
    const { name, value } = event.target;
    setValues((current) => ({
      ...current,
      [name]: value,
      ...(name === "force" ? { entryType: "", courseId: "" } : {}),
      ...(name === "entryType" ? { courseId: "" } : {}),
    }));
    setErrors((current) => ({
      ...current,
      [name]: "",
      ...(name === "force" ? { entryType: "", courseId: "" } : {}),
      ...(name === "entryType" ? { courseId: "" } : {}),
    }));
    setStorageError("");
    setDraftReadError("");
  }

  function validateStep() {
    const stepFields = admissionSteps[step].fields;
    const nextErrors = {};
    stepFields.forEach((field) => {
      const value = values[field];
      if (!String(value).trim()) {
        nextErrors[field] = `Enter your ${admissionFieldLabels[field].toLowerCase()}.`;
      }
    });
    if (step === 0 && values.cnic.trim() && !/^\d{5}-?\d{7}-?\d$/.test(values.cnic.trim())) {
      nextErrors.cnic = "Enter a 13-digit CNIC, for example 12345-1234567-1.";
    }
    if (step === 1 && values.marks.trim()) {
      const marks = Number(values.marks);
      if (!Number.isFinite(marks) || marks < 0 || marks > 100) nextErrors.marks = "Enter marks from 0 to 100.";
    }
    setErrors((current) => ({ ...current, ...nextErrors }));
    return Object.keys(nextErrors).length === 0;
  }

  function goNext() {
    setDraftReadError("");
    if (validateStep()) setStep((current) => Math.min(current + 1, admissionSteps.length - 1));
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (step !== admissionSteps.length - 1) return;
    if (!selectedCourse) {
      setErrors((current) => ({ ...current, courseId: "Choose a course from the selected force." }));
      setStep(2);
      return;
    }

    const applicationId = `CP-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
    const submittedAt = new Date().toISOString();
    const application = {
      applicationId,
      submittedAt,
      personalInfo: {
        name: values.name.trim(),
        cnic: values.cnic.replace(/\D/g, ""),
        dateOfBirth: values.dateOfBirth,
        city: values.city.trim(),
      },
      education: {
        degree: values.degree.trim(),
        marks: Number(values.marks),
        institute: values.institute.trim(),
      },
      course: {
        id: selectedCourse.id,
        title: selectedCourse.title,
        force: selectedCourse.force,
        entryType: selectedCourse.entryType,
        duration: selectedCourse.duration,
        fee: selectedCourse.fee,
      },
    };
    const saveError = writeStoredJson(userStorageKey(STORAGE_KEYS.application, currentUser.email), application);
    if (saveError) {
      setStorageError(saveError);
      return;
    }
    const draftClearError = writeStoredJson(userStorageKey(STORAGE_KEYS.admissionDraft, currentUser.email), null);
    if (draftClearError) {
      setStorageError(draftClearError);
      return;
    }
    navigate("/payment", {
      state: {
        successMessage: `Your application was saved. Application ID: ${applicationId}`,
        applicationId,
      },
    });
  }

  function renderAdmissionField(field) {
    const commonProps = {
      id: field,
      label: admissionFieldLabels[field],
      value: values[field],
      onChange: updateField,
      error: errors[field],
    };
    if (field === "force") {
      return (
        <FormSelect key={field} {...commonProps}>
          <option value="">Choose a force</option>
          {[...new Set(coursesData.map((course) => course.force))].map((force) => <option key={force} value={force}>{force}</option>)}
        </FormSelect>
      );
    }
    if (field === "courseId") {
      return (
        <FormSelect key={field} {...commonProps}>
          <option value="">{values.entryType ? "Choose a course" : "Choose an entry type first"}</option>
          {availableCourses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}
        </FormSelect>
      );
    }
    if (field === "entryType") {
      return (
        <FormSelect key={field} {...commonProps}>
          <option value="">{values.force ? "Choose an entry type" : "Choose a force first"}</option>
          {availableEntryTypes.map((entry) => <option key={entry.id} value={entry.title}>{entry.title}</option>)}
        </FormSelect>
      );
    }
    const inputProps = field === "dateOfBirth"
      ? { type: "date", autoComplete: "bday" }
      : field === "cnic"
      ? { inputMode: "numeric", maxLength: 15, placeholder: "12345-1234567-1", hint: "Example: 12345-1234567-1. Dashes are optional." }
        : field === "marks"
          ? { type: "number", inputMode: "decimal", placeholder: "e.g. 85" }
          : { placeholder: field === "name" ? "Your full name" : field === "city" ? "Your city" : field === "degree" ? "e.g. Intermediate" : "Institute name" };
    return <FormField key={field} {...commonProps} {...inputProps} />;
  }

  return (
    <main className="form-page admission-page">
      <section className="form-card admission-card">
        <div className="form-heading">
          <span className="eyebrow">YOUR NEXT STEP</span>
          <h1>Admission <em>form.</em></h1>
          <p>Share a few details so we can help you choose the right preparation.</p>
        </div>
        <div className="admission-progress" aria-label={`Step ${step + 1} of ${admissionSteps.length}`}>
          <div className="progress-heading"><strong>Step {step + 1} of {admissionSteps.length}</strong><span>{admissionSteps[step].title}</span></div>
          <div className="progress-track" role="progressbar" aria-valuemin="1" aria-valuemax={admissionSteps.length} aria-valuenow={step + 1} aria-label="Admission form progress">
            <span style={{ width: `${((step + 1) / admissionSteps.length) * 100}%` }} />
          </div>
          <ol className="progress-steps">
            {admissionSteps.map((item, index) => <li className={index === step ? "is-current" : index < step ? "is-complete" : ""} key={item.title}><span>{index < step ? "✓" : index + 1}</span><small>{item.title}</small></li>)}
          </ol>
        </div>
        <form noValidate onSubmit={handleSubmit}>
          {step < 3 ? (
            <div className="form-grid admission-fields">
              {admissionSteps[step].fields.map((field) => renderAdmissionField(field))}
            </div>
          ) : (
            <section className="admission-review" aria-labelledby="review-heading">
              <h2 id="review-heading">Review your details</h2>
              <dl>
                {admissionSteps.slice(0, 3).flatMap((item) => item.fields).map((field) => (
                  <div key={field}><dt>{admissionFieldLabels[field]}</dt><dd>{field === "courseId" ? selectedCourse?.title : values[field]}{field === "marks" ? "%" : ""}</dd></div>
                ))}
              </dl>
              <p className="demo-note">Your details are saved in this browser and are not sent to a server.</p>
            </section>
          )}
          {(draftReadError || storageError) && <p className="field-error form-storage-error" role="alert">{draftReadError || storageError}</p>}
          <div className="form-navigation">
            <button className="button button-secondary" type="button" onClick={() => { setDraftReadError(""); setStep((current) => Math.max(current - 1, 0)); setErrors({}); }} disabled={step === 0}>Back</button>
            {step < 3
              ? <button className="button button-green" type="button" onClick={goNext}>Next <ArrowIcon /></button>
              : <button className="button button-green" type="submit">Submit application <ArrowIcon /></button>}
          </div>
        </form>
      </section>
    </main>
  );
}

const scheduleDays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const weekDaysFromSunday = ["Sunday", ...scheduleDays];

function getClassStart(item, now = new Date()) {
  const start = new Date(now);
  const dayOffset = (weekDaysFromSunday.indexOf(item.day) - now.getDay() + 7) % 7;
  const [hours, minutes] = item.startTime.split(":").map(Number);
  start.setDate(now.getDate() + dayOffset);
  start.setHours(hours, minutes, 0, 0);
  return start;
}

function getClassStatus(item, now = new Date()) {
  const start = getClassStart(item, now);
  const end = new Date(start.getTime() + item.durationMinutes * 60_000);
  if (now < start) return { status: "upcoming", start };
  if (now < end) return { status: "live", start };
  return { status: "completed", start };
}

function formatCountdown(milliseconds) {
  const minutesUntil = Math.max(0, Math.ceil(milliseconds / 60_000));
  const hours = Math.floor(minutesUntil / 60);
  const minutes = minutesUntil % 60;
  return `Starts in ${hours}h ${minutes}m`;
}

function readAttendanceRecords(email) {
  if (!email) return { records: [], error: "" };
  const stored = readStoredJson(userStorageKey(STORAGE_KEYS.classAttendance, email));
  if (stored.error) return { records: [], error: stored.error };
  if (stored.value === null) return { records: [], error: "" };
  if (!Array.isArray(stored.value)) {
    console.error("The saved class attendance record is invalid.");
    return { records: [], error: "Saved attendance information is invalid and could not be loaded." };
  }
  const records = [];
  for (const record of stored.value) {
    if (!record || typeof record.classId !== "string" || typeof record.markedAt !== "string"
      || !Number.isFinite(new Date(record.markedAt).getTime())) {
      console.error("The saved class attendance record is invalid.");
      return { records: [], error: "Saved attendance information is invalid and could not be loaded." };
    }
    const classInfo = scheduleData.find((scheduledClass) => scheduledClass.id === record.classId);
    const markedAt = new Date(record.markedAt);
    records.push({
      classId: record.classId,
      className: typeof record.className === "string" ? record.className : classInfo?.subject || "Class",
      date: typeof record.date === "string" ? record.date : markedAt.toLocaleDateString(),
      time: typeof record.time === "string" ? record.time : markedAt.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }),
      markedAt: record.markedAt,
    });
  }
  return { records, error: "" };
}

function useAttendanceRecords(email) {
  const [attendance, setAttendance] = useState(() => readAttendanceRecords(email));
  const storageKey = email ? userStorageKey(STORAGE_KEYS.classAttendance, email) : "";

  useEffect(() => {
    const refresh = () => setAttendance(readAttendanceRecords(email));
    refresh();
    window.addEventListener("cadetpath-storage-change", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("cadetpath-storage-change", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [email]);

  function markAttendance(item) {
    if (!email || !storageKey) return { error: "Please log in to mark attendance." };
    const latest = readAttendanceRecords(email);
    if (latest.error) {
      setAttendance(latest);
      return { error: latest.error };
    }
    const existing = latest.records.find((record) => record.classId === item.id);
    if (existing) {
      setAttendance(latest);
      return { record: existing, alreadyMarked: true };
    }
    const markedAt = new Date();
    const record = {
      classId: item.id,
      className: item.subject,
      date: markedAt.toLocaleDateString(),
      time: markedAt.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }),
      markedAt: markedAt.toISOString(),
    };
    const nextAttendance = [...latest.records, record];
    const error = writeStoredJson(storageKey, nextAttendance);
    if (!error) setAttendance({ records: nextAttendance, error: "" });
    return error ? { error } : { record, alreadyMarked: false };
  }

  return { ...attendance, markAttendance };
}

function AttendanceButton({ item, currentUser, attendance, onMark }) {
  const navigate = useNavigate();
  const [toastMessage, setToastMessage] = useState("");
  const [error, setError] = useState("");
  const record = attendance.records.find((entry) => entry.classId === item.id);

  useEffect(() => {
    if (!toastMessage) return undefined;
    const timeoutId = window.setTimeout(() => setToastMessage(""), 5000);
    return () => window.clearTimeout(timeoutId);
  }, [toastMessage]);

  function handleMarkAttendance() {
    if (!currentUser) {
      navigate("/login", { state: { successMessage: "Please log in to mark attendance.", from: { pathname: `/classroom/${item.id}` } } });
      return;
    }
    const result = onMark(item);
    if (result.error) {
      setError(result.error);
      return;
    }
    if (!result.alreadyMarked) setToastMessage(`Attendance marked for ${item.subject}`);
  }

  return (
    <div className="attendance-control">
      <button className="button button-green" type="button" onClick={handleMarkAttendance} disabled={Boolean(record)}>
        {record
          ? <><span aria-hidden="true">✓</span> Attendance marked <small>{record.time}</small></>
          : "Mark attendance"}
      </button>
      {error && <p className="field-error" role="alert">{error}</p>}
      {attendance.error && <p className="field-error" role="alert">{attendance.error}</p>}
      {toastMessage && (
        <div className="toast-message attendance-toast" role="status" aria-live="polite">
          <span className="toast-icon" aria-hidden="true">✓</span>
          <p>{toastMessage}</p>
        </div>
      )}
    </div>
  );
}

function ClassSchedulePage() {
  const [subject, setSubject] = useState("All subjects");
  const [now, setNow] = useState(() => new Date());
  const currentUser = readCurrentUser();
  const attendance = useAttendanceRecords(currentUser?.email || "");
  const today = new Intl.DateTimeFormat("en", { weekday: "long" }).format(new Date());
  const subjects = [...new Set(scheduleData.map((item) => item.subject))].sort();

  useEffect(() => {
    const timerId = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timerId);
  }, []);

  return (
    <main className="info-page schedule-page">
      <div className="info-page-heading">
        <span className="eyebrow">PLAN YOUR WEEK</span>
        <h1>Class schedule.</h1>
        <p>Find your next lesson, instructor and class location.</p>
      </div>
      <div className="schedule-toolbar">
        <label htmlFor="schedule-subject">Filter by subject</label>
        <select id="schedule-subject" value={subject} onChange={(event) => setSubject(event.target.value)}>
          <option>All subjects</option>
          {subjects.map((item) => <option key={item}>{item}</option>)}
        </select>
        <span className="schedule-today-label">Today: {today}</span>
      </div>
      <div className="weekly-timetable">
        {scheduleDays.map((day) => {
          const classes = scheduleData.filter((item) => item.day === day && (subject === "All subjects" || item.subject === subject));
          return (
            <section className={`schedule-day${day === today ? " is-today" : ""}`} key={day} aria-label={`${day}${day === today ? ", today" : ""}`}>
              <h2>{day}{day === today && <span className="today-badge">Today</span>}</h2>
              {classes.length ? (
                <div className="schedule-class-list">
                  {classes.map((item) => {
                    const classStatus = getClassStatus(item, now);
                    const statusLabel = classStatus.status === "live" ? "Live now" : classStatus.status === "completed" ? "Completed" : "Upcoming";
                    return (
                      <article className="schedule-class" key={item.id}>
                        <div className="schedule-class-title"><h3>{item.subject}</h3><time>{item.time}</time></div>
                        <p><strong>Instructor:</strong> {item.instructor}</p>
                        <p><strong>{item.location === "Online" ? "Online class" : "Room"}:</strong> {item.location}</p>
                        <div className={`class-status class-status-${classStatus.status}`}>
                          <strong>{statusLabel}</strong>
                          {classStatus.status === "upcoming" && <span>{formatCountdown(classStatus.start.getTime() - now.getTime())}</span>}
                          {classStatus.status === "live" && (item.meetLink
                            ? <a className="button button-green" href={item.meetLink} target="_blank" rel="noopener noreferrer">Join class</a>
                            : <Link className="button button-green" to={`/classroom/${item.id}`}>Join class</Link>)}
                          {classStatus.status === "live" && <AttendanceButton item={item} currentUser={currentUser} attendance={attendance} onMark={attendance.markAttendance} />}
                          {classStatus.status === "completed" && <Link className="button button-secondary" to={`/classroom/${item.id}#recording`}>Watch recording</Link>}
                        </div>
                      </article>
                    );
                  })}
                </div>
              ) : <p className="schedule-no-classes">No classes for this subject.</p>}
            </section>
          );
        })}
      </div>
    </main>
  );
}

function ClassroomPage() {
  const { classId } = useParams();
  const item = scheduleData.find((scheduledClass) => scheduledClass.id === classId);
  const currentUser = readCurrentUser();
  const attendance = useAttendanceRecords(currentUser?.email || "");

  if (!item) return <NotFoundPage />;

  return (
    <main className="info-page classroom-page">
      <div className="info-page-heading">
        <span className="eyebrow">ONLINE CLASSROOM</span>
        <h1>{item.subject}</h1>
        <p>Instructor: {item.instructor}</p>
      </div>
      <div className="classroom-grid">
        <section className="classroom-panel" aria-labelledby="classroom-topics-heading">
          <h2 id="classroom-topics-heading">Class topics</h2>
          <ul>{item.topics.map((topic) => <li key={topic}>{topic}</li>)}</ul>
          <a className="button button-secondary" href={`/resources/${item.notesFile}`} download>Download notes</a>
          <div className="classroom-attendance">
            <h2>Attendance</h2>
            <AttendanceButton item={item} currentUser={currentUser} attendance={attendance} onMark={attendance.markAttendance} />
          </div>
        </section>
        <section className="classroom-panel classroom-recording" id="recording" aria-labelledby="classroom-recording-heading">
          <h2 id="classroom-recording-heading">Class recording</h2>
          {item.recordingUrl
            ? <a className="button button-green" href={item.recordingUrl} target="_blank" rel="noopener noreferrer">Watch recording</a>
            : <p>Recording will be available after the class</p>}
        </section>
      </div>
    </main>
  );
}

function MockTestsPage() {
  const currentUser = readCurrentUser();
  const storedResults = readTestResults(currentUser.email);
  const results = storedResults.results;

  return (
    <main className="info-page mock-tests-page">
      <div className="info-page-heading">
        <span className="eyebrow">PRACTISE WITH PURPOSE</span>
        <h1>Mock <em>tests.</em></h1>
        <p>Choose a practice test and work through one question at a time.</p>
      </div>
      <div className="mock-test-grid">
        {mockTestsData.map((test) => (
          <article className="mock-test-card" key={test.id}>
            <span className="eyebrow">TIMED PRACTICE</span>
            <h2>{test.title}</h2>
            <p>{test.description}</p>
            {(() => {
              const attempts = results.filter((result) => result.testId === test.id);
              const bestScore = attempts.reduce((best, result) => Math.max(best, result.score), 0);
              return <p className="mock-test-status">{attempts.length
                ? `Attempted · Best score ${bestScore}% · ${attempts.length} attempt${attempts.length === 1 ? "" : "s"}`
                : "Not attempted"}</p>;
            })()}
            <div className="mock-test-meta"><span>{test.questions.length} questions</span><span>{Math.floor(test.durationSeconds / 60)} minutes</span></div>
            <Link className="button button-green" to={`/mock-tests/${test.id}`}>
              {results.some((result) => result.testId === test.id) ? "Retake test" : "Start test"} <ArrowIcon />
            </Link>
          </article>
        ))}
      </div>
      {storedResults.error && <p className="field-error" role="alert">{storedResults.error}</p>}
      <p className="schedule-demo-note">Practice questions help you review your progress. Results are saved in this browser.</p>
    </main>
  );
}

function isSavedTestResult(result) {
  return result
    && typeof result === "object"
    && typeof result.id === "string"
    && (result.attemptId === undefined || typeof result.attemptId === "string")
    && typeof result.testId === "string"
    && typeof result.testTitle === "string"
    && (result.testName === undefined || typeof result.testName === "string")
    && typeof result.completedAt === "string"
    && Number.isFinite(new Date(result.completedAt).getTime())
    && Number.isFinite(result.score)
    && Number.isFinite(result.correct)
    && Number.isFinite(result.wrong)
    && Number.isFinite(result.total)
    && Number.isFinite(result.timeTakenSeconds)
    && (result.totalQuestions === undefined || Number.isFinite(result.totalQuestions))
    && (result.correctCount === undefined || Number.isFinite(result.correctCount))
    && (result.wrongCount === undefined || Number.isFinite(result.wrongCount))
    && Array.isArray(result.subjectScores)
    && result.subjectScores.every((item) => item
      && typeof item.subject === "string"
      && Number.isFinite(item.correct)
      && Number.isFinite(item.total));
}

function readTestResults(email) {
  const stored = readStoredJson(userStorageKey(STORAGE_KEYS.testResults, email));
  if (stored.error) return { results: [], error: stored.error };
  if (stored.value === null) return { results: [], error: "" };
  if (!Array.isArray(stored.value) || !stored.value.every(isSavedTestResult)) {
    console.error("The saved CadetPath test results are invalid.");
    return { results: [], error: "Saved test results are invalid. Clear this browser's CadetPath test data to continue." };
  }
  return {
    results: [...stored.value].sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime()),
    error: "",
  };
}

function formatDuration(seconds) {
  const safeSeconds = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(safeSeconds / 60);
  const remainingSeconds = safeSeconds % 60;
  return `${minutes}:${String(remainingSeconds).padStart(2, "0")}`;
}

function TimedMockTestPage() {
  const { testId } = useParams();
  const navigate = useNavigate();
  const currentUser = readCurrentUser();
  const test = mockTestsData.find((item) => item.id === testId);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [timeLeft, setTimeLeft] = useState(test?.durationSeconds || 0);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [answerError, setAnswerError] = useState(false);
  const [storageError, setStorageError] = useState("");
  const [unsavedResult, setUnsavedResult] = useState(null);
  const submissionGuardRef = useRef(false);
  const question = test?.questions[questionIndex];

  function finishTest(timeExpired = false) {
    if (!test || submitted || submissionGuardRef.current) return;
    submissionGuardRef.current = true;
    const correct = test.questions.reduce((count, item, index) => count + (answers[index] === item.answer ? 1 : 0), 0);
    const bySubject = test.questions.reduce((totals, item, index) => {
      if (!totals[item.subject]) totals[item.subject] = { subject: item.subject, correct: 0, total: 0 };
      totals[item.subject].total += 1;
      if (answers[index] === item.answer) totals[item.subject].correct += 1;
      return totals;
    }, {});
    const completedAt = new Date();
    const attemptId = `${test.id}-${completedAt.getTime()}-${Math.random().toString(36).slice(2, 8)}`;
    const result = {
      id: attemptId,
      attemptId,
      testId: test.id,
      testTitle: test.title,
      testName: test.title,
      score: Math.round((correct / test.questions.length) * 100),
      correct,
      correctCount: correct,
      wrong: test.questions.length - correct,
      wrongCount: test.questions.length - correct,
      total: test.questions.length,
      totalQuestions: test.questions.length,
      timeTakenSeconds: timeExpired ? test.durationSeconds : test.durationSeconds - timeLeft,
      completedAt: completedAt.toISOString(),
      date: completedAt.toLocaleDateString(),
      time: completedAt.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }),
      subjectScores: Object.values(bySubject),
    };
    setSubmitted(true);
    setUnsavedResult(result);
    const savedResults = readTestResults(currentUser.email);
    if (savedResults.error) {
      setStorageError(savedResults.error);
      return;
    }
    const saveError = writeStoredJson(userStorageKey(STORAGE_KEYS.testResults, currentUser.email), [...savedResults.results, result]);
    if (saveError) {
      setStorageError(saveError);
      return;
    }
    navigate("/results", { state: { successMessage: `${test.title} completed. Your score: ${result.score}%.`, completedAttemptId: attemptId } });
  }

  function advanceQuestion() {
    if (answers[questionIndex] === undefined) {
      setAnswerError(true);
      return;
    }
    setAnswerError(false);
    setQuestionIndex((current) => Math.min(test.questions.length - 1, current + 1));
  }

  function requestSubmit() {
    if (answers[questionIndex] === undefined) {
      setAnswerError(true);
      return;
    }
    setAnswerError(false);
    setConfirmSubmit(true);
  }

  useEffect(() => {
    if (!test || submitted) return undefined;
    const intervalId = window.setInterval(() => {
      setTimeLeft((remaining) => {
        if (remaining <= 1) {
          window.clearInterval(intervalId);
          return 0;
        }
        return remaining - 1;
      });
    }, 1000);
    return () => window.clearInterval(intervalId);
  }, [test?.id, submitted]);

  useEffect(() => {
    if (timeLeft === 0 && test && !submitted) finishTest(true);
  }, [timeLeft, submitted, test]);

  if (!test) return <NotFoundPage />;
  if (submitted) {
    return (
      <main className="info-page timed-test-page">
        <section className="test-finished-card">
          <span className="eyebrow">TEST COMPLETE</span>
          <h1>{test.title} results</h1>
          {unsavedResult && <p>Your score: <strong>{unsavedResult.score}%</strong> · {unsavedResult.correct} correct · {unsavedResult.wrong} incorrect</p>}
          {storageError && <p className="field-error" role="alert">{storageError}</p>}
          <div className="test-finished-actions">
            <Link className="button button-green" to="/mock-tests">Back to mock tests</Link>
            <Link className="button button-secondary" to="/results">View results</Link>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="info-page timed-test-page">
      <div className="test-screen-heading">
        <Link className="back-link" to="/mock-tests">← All mock tests</Link>
        <div><span className="eyebrow">{test.title.toUpperCase()}</span><h1>{test.title}</h1></div>
        <div className={`test-countdown${timeLeft <= 60 ? " is-warning" : ""}`} aria-live="polite">
          <span>Time remaining</span><strong>{formatDuration(timeLeft)}</strong>
        </div>
      </div>
      {timeLeft <= 60 && timeLeft > 0 && <p className="timer-warning" role="alert">One minute left. Review your answers and submit before time runs out.</p>}
      <section className="test-question-card" aria-labelledby="question-prompt">
        <div className="question-indicator">Question {questionIndex + 1} of {test.questions.length}</div>
        <div className="question-progress" aria-hidden="true"><span style={{ width: `${((questionIndex + 1) / test.questions.length) * 100}%` }} /></div>
        <p className="question-subject">{question.subject}</p>
        <h2 id="question-prompt">{question.prompt}</h2>
        <fieldset className="test-options">
          <legend className="visually-hidden">Choose one answer</legend>
          {question.options.map((option, index) => (
            <label className={`test-option${answers[questionIndex] === index ? " is-selected" : ""}`} key={option}>
              <input
                type="radio"
                name={`question-${questionIndex}`}
                checked={answers[questionIndex] === index}
                onChange={() => {
                  setAnswers((current) => ({ ...current, [questionIndex]: index }));
                  setAnswerError(false);
                }}
              />
              <span className="option-letter">{String.fromCharCode(65 + index)}</span>
              <span>{option}</span>
            </label>
          ))}
        </fieldset>
        {answerError && <p className="field-error answer-validation-message" role="alert">Please select an answer to continue.</p>}
        <div className="test-navigation">
          <button className="button button-secondary" type="button" onClick={() => {
            setAnswerError(false);
            setQuestionIndex((current) => Math.max(0, current - 1));
          }} disabled={questionIndex === 0}>Previous</button>
          {questionIndex < test.questions.length - 1
            ? <button className="button button-green" type="button" onClick={advanceQuestion}>Next <ArrowIcon /></button>
            : <button className="button button-green" type="button" onClick={requestSubmit}>Submit test</button>}
        </div>
      </section>
      {confirmSubmit && (
        <div className="submit-confirmation" role="alertdialog" aria-labelledby="submit-confirmation-title" aria-describedby="submit-confirmation-description">
          <h2 id="submit-confirmation-title">Submit this test?</h2>
          <p id="submit-confirmation-description">You won’t be able to change your answers after submitting. Unanswered questions count as incorrect.</p>
          <div><button className="button button-secondary" type="button" onClick={() => setConfirmSubmit(false)}>Keep working</button><button className="button button-green" type="button" onClick={() => finishTest()}>Confirm submit</button></div>
        </div>
      )}
    </main>
  );
}

function MockTestRoute() {
  const { testId } = useParams();
  return <TimedMockTestPage key={testId} />;
}

function ResultsPage() {
  const location = useLocation();
  const currentUser = readCurrentUser();
  const [storedResults, setStoredResults] = useState(() => readTestResults(currentUser.email));
  const [subjectMode, setSubjectMode] = useState("latest");
  const [expandedResultId, setExpandedResultId] = useState("");
  const [confirmClear, setConfirmClear] = useState(false);
  const results = storedResults.results;
  const latest = results[0];
  const nextTestIndex = latest
    ? (mockTestsData.findIndex((test) => test.id === latest.testId) + 1) % mockTestsData.length
    : 0;
  const subjectResults = subjectMode === "latest" ? (latest ? [latest] : []) : results;
  const subjectTotals = subjectResults.reduce((totals, result) => {
    result.subjectScores.forEach((item) => {
      if (!totals[item.subject]) totals[item.subject] = { subject: item.subject, correct: 0, total: 0 };
      totals[item.subject].correct += item.correct;
      totals[item.subject].total += item.total;
    });
    return totals;
  }, {});
  const subjects = Object.values(subjectTotals).map((item) => ({ ...item, score: Math.round((item.correct / item.total) * 100) }));
  const weakest = [...subjects].sort((a, b) => a.score - b.score)[0];
  const history = [...results].reverse();
  const chartWidth = Math.max(760, history.length * 150);
  const chartHeight = 250;
  const chartLeft = 54;
  const chartRight = chartWidth - 25;
  const chartTop = 22;
  const chartBottom = 185;
  const points = history.map((result, index) => {
    const x = chartLeft + (history.length === 1 ? (chartRight - chartLeft) / 2 : index * (chartRight - chartLeft) / (history.length - 1));
    const y = chartBottom - (result.score / 100) * (chartBottom - chartTop);
    return { x, y, result };
  });

  function clearTestHistory() {
    const error = writeStoredJson(userStorageKey(STORAGE_KEYS.testResults, currentUser.email), []);
    if (error) {
      setStoredResults((current) => ({ ...current, error }));
      return;
    }
    setStoredResults({ results: [], error: "" });
    setExpandedResultId("");
    setConfirmClear(false);
  }

  return (
    <main className="info-page results-page">
      <div className="info-page-heading">
        <span className="eyebrow">YOUR PREPARATION, MEASURED</span>
        <h1>Results &amp; <em>analytics.</em></h1>
        <p>Track what’s improving and see where a little more practice can help.</p>
      </div>
      {location.state?.successMessage && <SuccessMessage>{location.state.successMessage}</SuccessMessage>}
      {storedResults.error && <p className="field-error results-storage-error" role="alert">{storedResults.error}</p>}
      {latest ? (
        <>
          <section className="latest-result-panel">
            <div className="latest-result-heading"><span className="eyebrow">LATEST TEST</span><h2>{latest.testName || latest.testTitle}</h2><p>{new Date(latest.completedAt).toLocaleString()}</p></div>
            <div className="latest-result-actions">
              <Link className="button button-green" to="/mock-tests">Take another test</Link>
              <Link className="button button-secondary" to={`/mock-tests/${mockTestsData[nextTestIndex].id}`}>Start next test</Link>
            </div>
            <div className="result-stat-grid">
              <div><span>Score</span><strong>{latest.score}%</strong></div>
              <div><span>Correct</span><strong>{latest.correctCount ?? latest.correct} / {latest.totalQuestions ?? latest.total}</strong></div>
              <div><span>Wrong</span><strong>{latest.wrongCount ?? latest.wrong}</strong></div>
              <div><span>Time taken</span><strong>{formatDuration(latest.timeTakenSeconds)}</strong></div>
            </div>
          </section>
          <div className="analytics-grid">
            <section className="analytics-panel subject-performance">
              <span className="eyebrow">SUBJECT BREAKDOWN</span>
              <h2>Subject-wise performance</h2>
              <div className="subject-mode-switch" role="group" aria-label="Subject performance range">
                <button className="button button-secondary" type="button" aria-pressed={subjectMode === "latest"} onClick={() => setSubjectMode("latest")}>Latest test</button>
                <button className="button button-secondary" type="button" aria-pressed={subjectMode === "all"} onClick={() => setSubjectMode("all")}>All tests combined</button>
              </div>
              <div className="subject-bars" role="list" aria-label={`${subjectMode === "latest" ? "Latest test" : "Combined"} subject performance`}>
                {subjects.map((item) => (
                  <div className="subject-bar-row" role="listitem" key={item.subject}>
                    <div className="subject-bar-label"><strong>{item.subject}</strong><span>{item.correct}/{item.total} correct · {item.score}%</span></div>
                    <div className="subject-bar-track" role="progressbar" aria-label={`${item.subject} score`} aria-valuemin="0" aria-valuemax="100" aria-valuenow={item.score}><span style={{ width: `${item.score}%` }} /></div>
                  </div>
                ))}
              </div>
            </section>
            <section className="analytics-panel progress-chart-panel">
              <span className="eyebrow">PAST TESTS</span>
              <h2>Score progress</h2>
              {history.length > 1 ? (
                <>
                  <div className="progress-chart-scroll">
                  <svg className="progress-chart" style={{ width: `${chartWidth}px` }} viewBox={`0 0 ${chartWidth} ${chartHeight}`} role="img" aria-label={`Line chart showing ${history.map((result) => `${result.testName || result.testTitle}: ${result.score}%`).join(", ")} in chronological order`}>
                    {[0, 50, 100].map((tick) => {
                      const y = chartBottom - (tick / 100) * (chartBottom - chartTop);
                      return <g key={tick}><line x1={chartLeft} x2={chartRight} y1={y} y2={y} /><text x="8" y={y + 6}>{tick}%</text></g>;
                    })}
                    <polyline points={points.map((point) => `${point.x},${point.y}`).join(" ")} />
                    {points.map(({ x, y, result }) => (
                      <g key={result.attemptId || result.id}>
                        <circle cx={x} cy={y} r="6"><title>{result.testName || result.testTitle}: {result.score}%</title></circle>
                        <text className="progress-chart-label" x={x} y="222" textAnchor="middle">
                          {(result.testName || result.testTitle).slice(0, 16)}
                          <title>{result.testName || result.testTitle}</title>
                        </text>
                      </g>
                    ))}
                  </svg>
                  </div>
                  <div className="chart-caption">{history.length} test attempts shown in chronological order</div>
                </>
              ) : <p className="chart-empty-message">Take another test to see your progress over time</p>}
            </section>
          </div>
          {weakest && (
            <aside className="improvement-tip">
              <span className="eyebrow">NEXT BEST STEP</span>
              <p>{weakest.score < 100
                ? <><strong>{weakest.subject} is your focus area ({weakest.score}%).</strong> Try a short review session, then take another timed {weakest.subject} mock test to measure your progress.</>
                : <><strong>{weakest.subject} is tied for your lowest subject score ({weakest.score}%).</strong> Keep sharpening it with timed practice and review any questions that took extra thought.</>}</p>
            </aside>
          )}
          <section className="test-history">
            <div className="test-history-heading"><h2 id="test-history">All attempts</h2><button className="button button-secondary" type="button" onClick={() => setConfirmClear(true)}>Clear test history</button></div>
            <div className="attempt-table-scroll">
              <table className="attempt-table">
                <thead><tr><th scope="col">Test name</th><th scope="col">Date</th><th scope="col">Score</th><th scope="col">Details</th></tr></thead>
                <tbody>{results.map((result) => {
                  const resultId = result.attemptId || result.id;
                  return (
                    <Fragment key={resultId}>
                      <tr>
                        <th scope="row">{result.testName || result.testTitle}</th>
                        <td>{new Date(result.completedAt).toLocaleString()}</td>
                        <td>{result.score}%</td>
                        <td><button className="button button-secondary" type="button" aria-expanded={expandedResultId === resultId} onClick={() => setExpandedResultId((current) => current === resultId ? "" : resultId)}>View details</button></td>
                      </tr>
                      {expandedResultId === resultId && (
                        <tr className="attempt-details-row">
                          <td colSpan="4">
                            <p>{result.correctCount ?? result.correct} correct · {result.wrongCount ?? result.wrong} wrong · {result.totalQuestions ?? result.total} questions · {formatDuration(result.timeTakenSeconds)}</p>
                            <ul>{result.subjectScores.map((item) => <li key={item.subject}>{item.subject}: {item.correct}/{item.total} correct</li>)}</ul>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}</tbody>
              </table>
            </div>
          </section>
          {confirmClear && (
            <ConfirmationDialog
              title="Clear test history?"
              description="This removes all saved mock test attempts and analytics for your account."
              confirmLabel="Clear test history"
              onCancel={() => setConfirmClear(false)}
              onConfirm={clearTestHistory}
            />
          )}
        </>
      ) : (
        !storedResults.error && <section className="results-empty"><h2>No test results yet</h2><p>Complete a mock test to see your score, subject breakdown and progress here.</p><Link className="button button-green" to="/mock-tests">Browse mock tests <ArrowIcon /></Link></section>
      )}
    </main>
  );
}

function StudentDashboard() {
  const location = useLocation();
  const currentUser = readCurrentUser();
  const [storedResults] = useState(() => readTestResults(currentUser.email));
  const results = storedResults.results;
  const latest = results[0];
  const averageScore = results.length
    ? Math.round(results.reduce((total, result) => total + result.score, 0) / results.length)
    : null;
  const attendance = useAttendanceRecords(currentUser.email);
  const recentAttendance = [...attendance.records].sort((a, b) => new Date(b.markedAt).getTime() - new Date(a.markedAt).getTime()).slice(0, 5);

  return (
    <main className="info-page dashboard-page">
      <div className="info-page-heading">
        <span className="eyebrow">YOUR STUDENT SPACE</span>
        <h1>Welcome{currentUser?.name ? `, ${currentUser.name}` : ""}.</h1>
        <p>Keep your preparation moving with your schedule and saved practice results.</p>
      </div>
      {location.state?.successMessage && <SuccessMessage>{location.state.successMessage}</SuccessMessage>}
      {storedResults.error && <p className="field-error results-storage-error" role="alert">{storedResults.error}</p>}
      <section className="dashboard-overview">
        <article className="dashboard-card">
          <span className="eyebrow">TEST PROGRESS</span>
          <h2>{results.length} test{results.length === 1 ? "" : "s"} taken</h2>
          <p>Latest score: <strong>{latest ? `${latest.score}%` : "—"}</strong></p>
          <p>Average score: <strong>{averageScore === null ? "—" : `${averageScore}%`}</strong></p>
          {latest && <p>Latest test: {latest.testName || latest.testTitle} · {latest.correctCount ?? latest.correct} correct</p>}
          <Link className="button button-green" to={latest ? "/results" : "/mock-tests"}>{latest ? "View results" : "Take a mock test"} <ArrowIcon /></Link>
        </article>
        <article className="dashboard-card">
          <span className="eyebrow">YOUR WEEK</span>
          <h2>Stay on schedule</h2>
          <p>Check upcoming classes, instructors and locations.</p>
          <Link className="button button-secondary" to="/schedule">Open class schedule <ArrowIcon /></Link>
        </article>
        <article className="dashboard-card">
          <span className="eyebrow">PROGRESS</span>
          <h2>See your analytics</h2>
          <p>Review subject performance and your scores over time.</p>
          <Link className="button button-secondary" to="/results">Results &amp; analytics <ArrowIcon /></Link>
        </article>
      </section>
      <section className="attendance-summary dashboard-attendance" aria-labelledby="attendance-summary-heading">
        <div className="attendance-summary-heading">
          <div><span className="eyebrow">CLASS PARTICIPATION</span><h2 id="attendance-summary-heading">Attendance</h2></div>
          <strong>{attendance.records.length} class{attendance.records.length === 1 ? "" : "es"} attended</strong>
        </div>
        {attendance.error && <p className="field-error" role="alert">{attendance.error}</p>}
        {recentAttendance.length ? (
          <ul>{recentAttendance.map((record) => (
            <li key={record.classId}>
              <span><strong>{record.className}</strong><small>{record.date} · {record.time}</small></span>
              <Link className="button button-secondary" to={`/classroom/${record.classId}`}>View class</Link>
            </li>
          ))}</ul>
        ) : <p>No class attendance recorded yet. Mark attendance from a live class or classroom.</p>}
      </section>
    </main>
  );
}

function isSavedApplication(value) {
  return value
    && typeof value === "object"
    && typeof value.applicationId === "string"
    && typeof value.submittedAt === "string"
    && Number.isFinite(new Date(value.submittedAt).getTime())
    && value.personalInfo
    && typeof value.personalInfo.name === "string"
    && typeof value.personalInfo.cnic === "string"
    && typeof value.personalInfo.dateOfBirth === "string"
    && typeof value.personalInfo.city === "string"
    && value.education
    && typeof value.education.degree === "string"
    && Number.isFinite(value.education.marks)
    && typeof value.education.institute === "string"
    && value.course
    && typeof value.course.id === "string"
    && typeof value.course.title === "string"
    && typeof value.course.force === "string"
    && (value.course.entryType === undefined || typeof value.course.entryType === "string")
    && typeof value.course.fee === "number"
    && Number.isFinite(value.course.fee);
}

function ApplicationDestination({ page }) {
  const location = useLocation();
  const navigate = useNavigate();
  const currentUser = readCurrentUser();
  const [confirmPayment, setConfirmPayment] = useState(false);
  const [confirmCancelApplication, setConfirmCancelApplication] = useState(false);
  const [cancelError, setCancelError] = useState("");
  const [storedApplication] = useState(() => {
    const result = readStoredJson(userStorageKey(STORAGE_KEYS.application, currentUser.email));
    if (result.error) return { application: null, error: result.error };
    if (result.value === null) return { application: null, error: "" };
    if (!isSavedApplication(result.value)) {
      console.error("The saved CadetPath application record is invalid.");
      return { application: null, error: "Saved application information is invalid. Submit the admission form again." };
    }
    return { application: result.value, error: "" };
  });
  const [storedPayment] = useState(() => {
    const result = readStoredJson(userStorageKey(STORAGE_KEYS.payment, currentUser.email));
    if (result.error) return { record: null, error: result.error };
    if (result.value === null) return { record: null, error: "" };
    const record = result.value;
    const valid = record
      && typeof record.applicationId === "string"
      && typeof record.amount === "number"
      && typeof record.paidAt === "string"
      && Number.isFinite(new Date(record.paidAt).getTime());
    if (!valid) {
      console.error("The saved CadetPath payment record is invalid.");
      return { record: null, error: "Saved payment information is invalid. Confirm the payment again to replace it." };
    }
    return { record, error: "" };
  });
  const [paymentRecord, setPaymentRecord] = useState(storedPayment.record);
  const [paymentReadError, setPaymentReadError] = useState(storedPayment.error);
  const application = storedApplication.application;
  const successMessage = location.state?.successMessage
    || (page === "Fee payment" && application ? `Application saved. Application ID: ${application.applicationId}` : "");

  function cancelApplication() {
    const applicationClearError = writeStoredJson(userStorageKey(STORAGE_KEYS.application, currentUser.email), null);
    if (applicationClearError) {
      setCancelError(applicationClearError);
      return;
    }
    const paymentClearError = writeStoredJson(userStorageKey(STORAGE_KEYS.payment, currentUser.email), null);
    if (paymentClearError) {
      setCancelError(paymentClearError);
      return;
    }
    const draftClearError = writeStoredJson(userStorageKey(STORAGE_KEYS.admissionDraft, currentUser.email), null);
    if (draftClearError) {
      setCancelError(draftClearError);
      return;
    }
    navigate("/admission", { state: { successMessage: "The saved application was cancelled." } });
  }

  function recordPayment() {
    if (!application) return;
    const record = {
      applicationId: application.applicationId,
      amount: application.course.fee,
      paidAt: new Date().toISOString(),
    };
    const error = writeStoredJson(userStorageKey(STORAGE_KEYS.payment, currentUser.email), record);
    if (error) {
      setCancelError(error);
      setConfirmPayment(false);
      return;
    }
    setPaymentReadError("");
    setPaymentRecord(record);
    navigate("/receipt", { state: { successMessage: "Your payment confirmation has been saved." } });
  }

  return (
    <main className="info-page application-page">
      <div className="info-page-heading">
        <span className="eyebrow">CADETPATH ADMISSIONS</span>
        <h1>{page}</h1>
        <p>{page === "Fee payment" ? "Review your saved application before continuing." : "Your saved application details are shown below."}</p>
      </div>
      {successMessage && <SuccessMessage>{successMessage}</SuccessMessage>}
      {storedApplication.error && <p className="field-error form-storage-error" role="alert">{storedApplication.error}</p>}
      {paymentReadError && <p className="field-error form-storage-error" role="alert">{paymentReadError}</p>}
      {application ? (
        <section className="application-summary" aria-label="Saved application details">
          <div className="application-summary-header">
            <span className="eyebrow">APPLICATION SUMMARY</span>
            <strong className="application-id">{application.applicationId}</strong>
          </div>
          <dl>
            <div><dt>Student name</dt><dd>{application.personalInfo.name}</dd></div>
            <div><dt>Course</dt><dd>{application.course.title}</dd></div>
            <div><dt>Force</dt><dd>{application.course.force}</dd></div>
            {application.course.entryType && <div><dt>Entry type</dt><dd>{application.course.entryType}</dd></div>}
            <div><dt>Course fee</dt><dd>PKR {application.course.fee.toLocaleString("en-PK")}</dd></div>
            <div><dt>Application ID</dt><dd>{application.applicationId}</dd></div>
            <div><dt>Application date</dt><dd>{new Date(application.submittedAt).toLocaleDateString()}</dd></div>
          </dl>
          {page === "Fee payment" ? (
            <div className="application-actions">
              <p>Continue to record your course fee confirmation.</p>
              <button className="button button-green" type="button" onClick={() => setConfirmPayment(true)}>Continue to payment <ArrowIcon /></button>
              <button className="button button-secondary" type="button" onClick={() => setConfirmCancelApplication(true)}>Cancel application</button>
            </div>
          ) : (
            <div className="application-actions">
              {paymentRecord && paymentRecord.applicationId === application.applicationId
                ? <p>Payment confirmed: PKR {paymentRecord.amount.toLocaleString("en-PK")} · {new Date(paymentRecord.paidAt).toLocaleDateString()}</p>
                : <p>No payment confirmation has been recorded for this application.</p>}
              <Link className="button button-secondary" to="/payment">Back to fee payment</Link>
            </div>
          )}
        </section>
      ) : (
        !storedApplication.error && (
          <div className="application-empty" role="status">
            <h2>No saved application yet</h2>
            <p>Submit the Admission Form to see your application and fee details here.</p>
            <Link className="button button-green" to="/admission">Open Admission Form <ArrowIcon /></Link>
          </div>
        )
      )}
      {confirmPayment && application && page === "Fee payment" && (
        <ConfirmationDialog
          title="Confirm course fee?"
          description={`Record a fee confirmation of PKR ${application.course.fee.toLocaleString("en-PK")} for this application?`}
          confirmLabel="Confirm payment"
          onCancel={() => setConfirmPayment(false)}
          onConfirm={recordPayment}
        />
      )}
      {confirmCancelApplication && application && page === "Fee payment" && (
        <ConfirmationDialog
          title="Cancel this application?"
          description="This removes the saved application and its fee details from this browser. You can start again from the Admission Form."
          confirmLabel="Yes, cancel application"
          onCancel={() => setConfirmCancelApplication(false)}
          onConfirm={cancelApplication}
        />
      )}
      {cancelError && <p className="field-error" role="alert">{cancelError}</p>}
      <p className="application-demo-note">Details are saved in this browser and are not sent to a server.</p>
    </main>
  );
}

function StudyMaterialPage() {
  const [search, setSearch] = useState("");
  const [subject, setSubject] = useState("All subjects");
  const [unavailableFiles, setUnavailableFiles] = useState([]);
  const [fileMessage, setFileMessage] = useState("");
  const subjects = [...new Set(studyData.resources.map((resource) => resource.subject).filter((item) => item !== "All subjects"))].sort();
  const query = search.trim().toLowerCase();
  const resources = studyData.resources.filter((resource) => (
    (subject === "All subjects" || resource.subject === subject)
      && `${resource.title} ${resource.subject} ${resource.description}`.toLowerCase().includes(query)
  ));

  useEffect(() => {
    let active = true;
    Promise.all(studyData.resources.map(async (resource) => {
      try {
        const response = await fetch(`/resources/${resource.fileName}`, { method: "HEAD" });
        return response.ok ? null : resource.id;
      } catch (error) {
        console.error(`Unable to check the resource file ${resource.fileName}.`, error);
        return resource.id;
      }
    })).then((unavailable) => {
      if (active) setUnavailableFiles(unavailable.filter(Boolean));
    });
    return () => { active = false; };
  }, []);

  function reportUnavailable(event, resource) {
    if (!unavailableFiles.includes(resource.id)) return;
    event.preventDefault();
    setFileMessage(`${resource.title} is temporarily unavailable. Please try again later.`);
  }

  return (
    <main className="info-page study-material-page">
      <div className="info-page-heading">
        <span className="eyebrow">LEARN AT YOUR OWN PACE</span>
        <h1>Study materials and instructors.</h1>
        <p>Browse preparation guides and meet the instructors supporting your learning.</p>
      </div>
      <section className="study-resources-section" aria-labelledby="study-resources-heading">
        <div className="content-section-heading">
          <div><span className="eyebrow">YOUR STUDY LIBRARY</span><h2 id="study-resources-heading">Ready-to-use resources</h2></div>
          <p>View each PDF in a new tab or download it for later.</p>
        </div>
        <div className="resource-filters">
          <label className="resource-search">
            <span className="visually-hidden">Search study materials</span>
            <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search resources..." />
          </label>
          <label className="resource-subject-filter">
            <span className="visually-hidden">Filter by subject</span>
            <select value={subject} onChange={(event) => setSubject(event.target.value)}>
              <option>All subjects</option>
              {subjects.map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
        </div>
        {resources.length ? (
          <div className="resource-grid">
            {resources.map((resource) => (
              <article className="resource-card" key={resource.id}>
                <div className="resource-card-top"><span className="resource-subject">{resource.subject}</span><span>{resource.pages} pages</span></div>
                <h3>{resource.title}</h3>
                <p>{resource.description}</p>
                {unavailableFiles.includes(resource.id) && <p className="field-error" role="status">This file is temporarily unavailable. Please try again later.</p>}
                <div className="resource-actions">
                  <a className="button button-secondary" href={`/resources/${resource.fileName}`} target="_blank" rel="noopener noreferrer" onClick={(event) => reportUnavailable(event, resource)}>View</a>
                  <a className="button button-green" href={`/resources/${resource.fileName}`} download={resource.fileName} onClick={(event) => reportUnavailable(event, resource)}>Download</a>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="no-courses" role="status"><h2>No study materials found</h2><p>Try a different search or subject filter.</p></div>
        )}
        {fileMessage && <p className="field-error" role="status">{fileMessage}</p>}
      </section>
      <section className="instructors-section" aria-labelledby="instructors-heading">
        <div className="content-section-heading">
          <div><span className="eyebrow">MEET YOUR GUIDES</span><h2 id="instructors-heading">Instructors</h2></div>
          <p>Meet the subject specialists supporting your preparation.</p>
        </div>
        <div className="instructor-grid">
          {studyData.instructors.map((instructor) => {
            const initials = instructor.name.split(/\s+/).map((part) => part[0]).join("");
            return (
              <article className="faculty-card" key={instructor.name}>
                <div className="faculty-photo" role="img" aria-label={`Initials for ${instructor.name}`}><span>{initials}</span></div>
                <div className="faculty-details">
                  <h3>{instructor.name}</h3>
                  <p className="faculty-qualification">{instructor.qualification}</p>
                  <dl><div><dt>Subject</dt><dd>{instructor.subject}</dd></div><div><dt>Experience</dt><dd>{instructor.experience}</dd></div></dl>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </main>
  );
}

function isStoredContactMessage(message) {
  return message
    && typeof message.reference === "string"
    && typeof message.name === "string"
    && typeof message.email === "string"
    && typeof message.phone === "string"
    && typeof message.subject === "string"
    && typeof message.message === "string"
    && typeof message.submittedAt === "string";
}

function ContactFaqPage() {
  const currentUser = readCurrentUser();
  const contactStorageKey = currentUser
    ? userStorageKey(STORAGE_KEYS.contactMessages, currentUser.email)
    : `${STORAGE_KEYS.contactMessages}.anonymous`;
  const [values, setValues] = useState({ name: "", email: "", phone: "", subject: "", message: "" });
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [storageError, setStorageError] = useState("");
  const [confirmation, setConfirmation] = useState(null);
  const [messageToDelete, setMessageToDelete] = useState(null);
  const submitTimer = useRef(null);
  const [savedMessages] = useState(() => {
    const result = readStoredJson(contactStorageKey);
    if (result.error) return { messages: [], error: result.error };
    if (result.value === null) return { messages: [], error: "" };
    const valid = Array.isArray(result.value) && result.value.every(isStoredContactMessage);
    if (!valid) {
      console.error("The saved CadetPath contact messages are invalid.");
      return { messages: [], error: "Saved messages could not be loaded. Please contact the academy by email." };
    }
    return { messages: result.value, error: "" };
  });
  const [messages, setMessages] = useState(savedMessages.messages);

  useEffect(() => () => window.clearTimeout(submitTimer.current), []);

  function updateField(event) {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: "" }));
    setConfirmation(null);
    setStorageError("");
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (isSubmitting) return;
    const nextErrors = {};
    if (values.name.trim().length < 2) nextErrors.name = "Enter your name.";
    if (!values.email.trim()) nextErrors.email = "Enter your email address.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) nextErrors.email = "Enter a valid email address.";
    const phoneDigits = values.phone.replace(/\D/g, "");
    if (!phoneDigits) nextErrors.phone = "Enter your phone number.";
    else if (phoneDigits.length < 7 || phoneDigits.length > 15) nextErrors.phone = "Enter a valid phone number.";
    if (!values.subject.trim()) nextErrors.subject = "Enter a subject.";
    if (!values.message.trim()) nextErrors.message = "Enter a message.";
    else if (values.message.trim().length < 10) nextErrors.message = "Your message must be at least 10 characters.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      return;
    }

    const submittedValues = {
      name: values.name.trim(),
      email: values.email.trim().toLowerCase(),
      phone: values.phone.trim(),
      subject: values.subject.trim(),
      message: values.message.trim(),
    };
    setIsSubmitting(true);
    submitTimer.current = window.setTimeout(() => {
      const currentMessages = readStoredJson(contactStorageKey);
      if (currentMessages.error) {
        setStorageError(currentMessages.error);
        setIsSubmitting(false);
        return;
      }
      if (currentMessages.value !== null
        && (!Array.isArray(currentMessages.value) || !currentMessages.value.every(isStoredContactMessage))) {
        console.error("The saved CadetPath contact messages are invalid.");
        setStorageError("Saved messages could not be updated. Please contact the academy by email.");
        setIsSubmitting(false);
        return;
      }

      const year = new Date().getFullYear();
      const sequenceKey = `${STORAGE_KEYS.contactMessageSequence}.${year}`;
      const sequenceResult = readStoredJson(sequenceKey);
      if (sequenceResult.error) {
        setStorageError(sequenceResult.error);
        setIsSubmitting(false);
        return;
      }
      const currentSequence = sequenceResult.value === null ? 0 : sequenceResult.value;
      if (!Number.isSafeInteger(currentSequence) || currentSequence < 0) {
        console.error("The saved CadetPath contact message sequence is invalid.");
        setStorageError("A message reference could not be created. Please contact the academy by email.");
        setIsSubmitting(false);
        return;
      }
      const nextSequence = currentSequence + 1;
      const sequenceError = writeStoredJson(sequenceKey, nextSequence);
      if (sequenceError) {
        setStorageError(sequenceError);
        setIsSubmitting(false);
        return;
      }

      const record = {
        ...submittedValues,
        reference: `CP-${year}-${String(nextSequence).padStart(4, "0")}`,
        submittedAt: new Date().toISOString(),
      };
      const nextMessages = [...(currentMessages.value || []), record];
      const saveError = writeStoredJson(contactStorageKey, nextMessages);
      if (saveError) {
        setStorageError(saveError);
        setIsSubmitting(false);
        return;
      }
      setMessages(nextMessages);
      setValues({ name: "", email: "", phone: "", subject: "", message: "" });
      setConfirmation(record);
      setStorageError("");
      setIsSubmitting(false);
    }, 350);
  }

  function deleteMessage() {
    if (!messageToDelete) return;
    const currentMessages = readStoredJson(contactStorageKey);
    if (currentMessages.error) {
      setStorageError(currentMessages.error);
      return;
    }
    if (!Array.isArray(currentMessages.value) || !currentMessages.value.every(isStoredContactMessage)) {
      console.error("The saved CadetPath contact messages are invalid.");
      setStorageError("Saved messages could not be updated. Please try again later.");
      return;
    }
    const nextMessages = currentMessages.value.filter((message) => message.reference !== messageToDelete.reference);
    const error = writeStoredJson(contactStorageKey, nextMessages);
    if (error) {
      setStorageError(error);
      return;
    }
    setMessages(nextMessages);
    setMessageToDelete(null);
    setStorageError("");
  }

  return (
    <main className="info-page contact-faq-page">
      <div className="info-page-heading">
        <span className="eyebrow">WE’RE HERE TO HELP</span>
        <h1>Contact and FAQs.</h1>
        <p>Send us a message or find answers to common questions.</p>
      </div>
      <section className="contact-layout" aria-label="Contact CadetPath">
        <div className="contact-form-panel">
          <span className="eyebrow">SEND A MESSAGE</span>
          <h2>How can we help?</h2>
          {confirmation && (
            <section className="contact-confirmation" role="status" aria-live="polite">
              <h3>Message received</h3>
              <p>Reference number: <strong>{confirmation.reference}</strong></p>
              <p>We will reply within 2 working days</p>
            </section>
          )}
          <form className="contact-form" noValidate onSubmit={handleSubmit}>
            <div className="form-field">
              <label htmlFor="contact-name">Name *</label>
              <input id="contact-name" name="name" required disabled={isSubmitting} value={values.name} onChange={updateField} autoComplete="name" placeholder="Your name" aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? "contact-name-error" : undefined} />
              {errors.name && <p className="field-error" id="contact-name-error" role="alert">{errors.name}</p>}
            </div>
            <div className="form-field">
              <label htmlFor="contact-email">Email *</label>
              <input id="contact-email" name="email" type="email" required disabled={isSubmitting} value={values.email} onChange={updateField} autoComplete="email" placeholder="you@example.com" aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? "contact-email-error" : undefined} />
              {errors.email && <p className="field-error" id="contact-email-error" role="alert">{errors.email}</p>}
            </div>
            <div className="form-field">
              <label htmlFor="contact-phone">Phone *</label>
              <input id="contact-phone" name="phone" type="tel" required disabled={isSubmitting} value={values.phone} onChange={updateField} autoComplete="tel" placeholder="+92 300 1234567" aria-invalid={Boolean(errors.phone)} aria-describedby={errors.phone ? "contact-phone-error" : undefined} />
              {errors.phone && <p className="field-error" id="contact-phone-error" role="alert">{errors.phone}</p>}
            </div>
            <div className="form-field">
              <label htmlFor="contact-subject">Subject *</label>
              <input id="contact-subject" name="subject" required disabled={isSubmitting} value={values.subject} onChange={updateField} placeholder="How can we help?" aria-invalid={Boolean(errors.subject)} aria-describedby={errors.subject ? "contact-subject-error" : undefined} />
              {errors.subject && <p className="field-error" id="contact-subject-error" role="alert">{errors.subject}</p>}
            </div>
            <div className="form-field">
              <label htmlFor="contact-message">Message *</label>
              <textarea id="contact-message" name="message" rows="5" required disabled={isSubmitting} value={values.message} onChange={updateField} placeholder="Write your message..." aria-invalid={Boolean(errors.message)} aria-describedby={errors.message ? "contact-message-error" : undefined} />
              {errors.message && <p className="field-error" id="contact-message-error" role="alert">{errors.message}</p>}
            </div>
            <button className="button button-green form-submit" type="submit" disabled={isSubmitting} aria-busy={isSubmitting}>
              {isSubmitting ? "Preparing confirmation…" : "Send message"} {!isSubmitting && <ArrowIcon />}
            </button>
            {isSubmitting && <p className="form-hint" role="status">Sending your message…</p>}
          </form>
          {storageError && <p className="field-error" role="alert">{storageError}</p>}
          {savedMessages.error && <p className="field-error" role="alert">{savedMessages.error}</p>}
          {currentUser && (
            <section className="my-messages" aria-labelledby="my-messages-heading">
              <h2 id="my-messages-heading">My messages</h2>
              {messages.length ? (
                <ul>
                  {messages.slice().reverse().map((message) => (
                    <li key={message.reference}>
                      <div>
                        <strong>{message.subject}</strong>
                        <p>{message.reference} · {new Date(message.submittedAt).toLocaleDateString()}</p>
                        <p>{message.message}</p>
                      </div>
                      <button className="button button-secondary" type="button" onClick={() => setMessageToDelete(message)}>Delete</button>
                    </li>
                  ))}
                </ul>
              ) : <p>No messages saved yet.</p>}
            </section>
          )}
        </div>
        <aside className="contact-details-panel">
          <span className="eyebrow">ACADEMY DETAILS</span>
          <h2>Get in touch</h2>
          <dl>
            <div><dt>Address</dt><dd>{contactData.contact.address}</dd></div>
            <div><dt>Phone</dt><dd><a href={`tel:${contactData.contact.phone.replace(/[^\d+]/g, "")}`}>{contactData.contact.phone}</a></dd></div>
            <div><dt>Admissions</dt><dd><a href={`mailto:${contactData.contact.admissionsEmail}`}>{contactData.contact.admissionsEmail}</a></dd></div>
            <div><dt>Support</dt><dd><a href={`mailto:${contactData.contact.supportEmail}`}>{contactData.contact.supportEmail}</a></dd></div>
            <div><dt>Hours</dt><dd>{contactData.contact.hours}</dd></div>
          </dl>
        </aside>
      </section>
      {messageToDelete && (
        <ConfirmationDialog
          title="Delete this message?"
          description="This removes the saved message from this browser."
          confirmLabel="Delete message"
          onCancel={() => setMessageToDelete(null)}
          onConfirm={deleteMessage}
        />
      )}
      <section className="faq-section" aria-labelledby="faq-heading">
        <div className="content-section-heading">
          <div><span className="eyebrow">GOOD TO KNOW</span><h2 id="faq-heading">Frequently asked questions</h2></div>
          <p>Always confirm official requirements with the relevant force.</p>
        </div>
        <div className="faq-list">
          {contactData.faqs.map((item) => (
            <details className="faq-item" key={item.question}>
              <summary>{item.question}<span aria-hidden="true">+</span></summary>
              <p>{item.answer}</p>
            </details>
          ))}
        </div>
      </section>
    </main>
  );
}

function NotFoundPage() {
  return (
    <main className="info-page not-found-page">
      <section className="not-found-card">
        <span className="not-found-code">404</span>
        <span className="eyebrow">THIS PAGE IS OFF THE MAP</span>
        <h1>Page not found.</h1>
        <p>We couldn’t find that page. Head back home to continue exploring CadetPath.</p>
        <Link className="button button-green" to="/">Back to Home <ArrowIcon /></Link>
      </section>
    </main>
  );
}

function SettingsPage() {
  const { settings, updateSettings, toggleFavorite, resetSettings, settingsError } = useAppSettings();
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetMessage, setResetMessage] = useState("");
  const favorites = coursesData.filter((course) => settings.favoriteCourseIds.includes(course.id));
  const recentlyViewed = settings.recentCourseIds
    .map((id) => coursesData.find((course) => course.id === id))
    .filter(Boolean);

  function confirmResetSettings() {
    resetSettings();
    setConfirmReset(false);
    setResetMessage("Your settings, favourites and recently viewed list have been reset.");
  }

  return (
    <main className="info-page settings-page">
      <div className="info-page-heading">
        <span className="eyebrow">PERSONALIZE YOUR EXPERIENCE</span>
        <h1>Settings.</h1>
        <p>Choose how CadetPath looks and keep track of courses you want to revisit. Changes save in this browser.</p>
      </div>
      {settingsError && <p className="field-error" role="alert">{settingsError}</p>}
      {resetMessage && <SuccessMessage>{resetMessage}</SuccessMessage>}
      <section className="settings-panel" aria-label="Display and language settings">
        <div className="settings-fields">
          <FormSelect id="settings-theme" label="Theme" value={settings.theme} onChange={(event) => updateSettings({ theme: event.target.value })}>
            <option value="light">Light</option><option value="dark">Dark</option><option value="high-contrast">High Contrast</option>
          </FormSelect>
          <FormSelect id="settings-text-size" label="Text size" value={settings.textSize} onChange={(event) => updateSettings({ textSize: event.target.value })}>
            <option value="normal">Comfortable (18px)</option><option value="large">Large (20px)</option><option value="extra-large">Extra large (22px)</option>
          </FormSelect>
          <FormSelect id="settings-language" label="Language" value={settings.language} onChange={(event) => updateSettings({ language: event.target.value })}>
            <option value="en">English</option><option value="ur">اردو</option>
          </FormSelect>
        </div>
        <fieldset className="favorite-course-list">
          <legend>Favourite courses</legend>
          <p>Select courses to save them in this browser.</p>
          {coursesData.map((course) => (
            <label className="favorite-course-option" key={course.id}>
              <input type="checkbox" checked={settings.favoriteCourseIds.includes(course.id)} onChange={() => toggleFavorite(course.id)} />
              <span><strong>{course.title}</strong><small>{course.force} · {course.entryType}</small></span>
            </label>
          ))}
          {!favorites.length && <p className="settings-empty">No favourite courses selected yet.</p>}
        </fieldset>
        <section className="recent-courses" aria-labelledby="recent-courses-title">
          <h2 id="recent-courses-title">Recently viewed courses</h2>
          {recentlyViewed.length ? (
            <ul>{recentlyViewed.map((course) => <li key={course.id}><Link to={`/courses/${course.id}`}>{course.title} <ArrowIcon /></Link></li>)}</ul>
          ) : <p className="settings-empty">Courses you open will appear here.</p>}
        </section>
        <div className="settings-actions">
          <p role="status">Your preferences save automatically on this device.</p>
          <button className="button button-secondary" type="button" onClick={() => setConfirmReset(true)}>Reset settings</button>
        </div>
      </section>
      {confirmReset && (
        <ConfirmationDialog
          title="Reset all settings?"
          description="This clears saved favourites and recently viewed courses, and restores the default display preferences."
          confirmLabel="Reset settings"
          onCancel={() => setConfirmReset(false)}
          onConfirm={confirmResetSettings}
        />
      )}
    </main>
  );
}

function Breadcrumbs() {
  const location = useLocation();
  const { settings } = useAppSettings();
  const isUrdu = settings.language === "ur";
  const pageLabels = {
    "/branches": isUrdu ? "برانچز" : "Branch information",
    "/courses": isUrdu ? "کورسز" : "Courses",
    "/signup": isUrdu ? "سائن اپ" : "Sign up",
    "/login": isUrdu ? "لاگ اِن" : "Login",
    "/admission": isUrdu ? "داخلہ فارم" : "Admission form",
    "/dashboard": isUrdu ? "ڈیش بورڈ" : "Dashboard",
    "/schedule": isUrdu ? "کلاس شیڈول" : "Class schedule",
    "/mock-tests": isUrdu ? "موک ٹیسٹس" : "Mock tests",
    "/results": isUrdu ? "نتائج" : "Results & analytics",
    "/study-material-instructors": isUrdu ? "مطالعے کا مواد" : "Study material & instructors",
    "/contact-faq": isUrdu ? "رابطہ اور سوالات" : "Contact & FAQ",
    "/payment": isUrdu ? "فیس کی ادائیگی" : "Fee payment",
    "/receipt": isUrdu ? "رسید" : "Payment receipt",
    "/settings": isUrdu ? "ترتیبات" : "Settings",
  };
  if (location.pathname === "/") return null;
  const label = pageLabels[location.pathname]
    || (location.pathname.startsWith("/courses/") ? (isUrdu ? "کورس کی تفصیل" : "Course details")
      : location.pathname.startsWith("/mock-tests/") ? (isUrdu ? "موک ٹیسٹ" : "Timed mock test")
        : location.pathname.startsWith("/classroom/") ? (isUrdu ? "کلاس روم" : "Classroom")
        : (isUrdu ? "صفحہ نہیں ملا" : "Page not found"));

  return (
    <nav className="breadcrumbs" aria-label={isUrdu ? "صفحے کا راستہ" : "Breadcrumb"} dir={isUrdu ? "rtl" : "ltr"} lang={isUrdu ? "ur" : "en"}>
      <ol>
        <li><Link to="/">{isUrdu ? "صفحہ اول" : "Home"}</Link></li>
        <li aria-current="page">{label}</li>
      </ol>
    </nav>
  );
}

function HashScroll() {
  const location = useLocation();
  useEffect(() => {
    if (location.hash) {
      window.requestAnimationFrame(() => document.getElementById(location.hash.slice(1))?.scrollIntoView());
    } else {
      window.scrollTo(0, 0);
    }
  }, [location.pathname, location.hash]);
  return null;
}

function ProtectedRoute({ children }) {
  const location = useLocation();
  return readCurrentUser()
    ? children
    : <Navigate to="/login" replace state={{ successMessage: "Please log in to access this page.", from: { pathname: location.pathname } }} />;
}

function App() {
  const initialSettings = useState(readSettings)[0];
  const [settings, setSettings] = useState(initialSettings.value);
  const [settingsError, setSettingsError] = useState(initialSettings.error);
  const [settingsDirty, setSettingsDirty] = useState(false);

  useEffect(() => {
    if (!settingsDirty) return;
    setSettingsError(writeStoredJson(STORAGE_KEYS.settings, settings));
  }, [settings, settingsDirty]);

  function updateSettings(update) {
    setSettings((current) => ({ ...current, ...update }));
    setSettingsDirty(true);
    setSettingsError("");
  }

  function toggleFavorite(courseId) {
    setSettings((current) => ({
      ...current,
      favoriteCourseIds: current.favoriteCourseIds.includes(courseId)
        ? current.favoriteCourseIds.filter((id) => id !== courseId)
        : [...current.favoriteCourseIds, courseId],
    }));
    setSettingsDirty(true);
    setSettingsError("");
  }

  function recordRecentlyViewed(courseId) {
    setSettings((current) => {
      if (current.recentCourseIds[0] === courseId) return current;
      return { ...current, recentCourseIds: [courseId, ...current.recentCourseIds.filter((id) => id !== courseId)].slice(0, 5) };
    });
    setSettingsDirty(true);
  }

  function resetSettings() {
    setSettings({ ...DEFAULT_SETTINGS, favoriteCourseIds: [], recentCourseIds: [] });
    setSettingsDirty(true);
    setSettingsError("");
  }

  const settingsContext = { settings, settingsError, updateSettings, toggleFavorite, recordRecentlyViewed, resetSettings };

  return (
    <SettingsContext.Provider value={settingsContext}>
      <div
        className="app-shell"
        data-theme={settings.theme}
        data-text-size={settings.textSize}
        lang={settings.language === "ur" ? "ur" : "en"}
        dir={settings.language === "ur" ? "rtl" : "ltr"}
      >
        <a className="skip-link" href="#main-content">Skip to main content</a>
        <Header />
        <HashScroll />
        <div className="route-shell" id="main-content" tabIndex="-1">
          <Breadcrumbs />
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/branches" element={<BranchInfoPage />} />
            <Route path="/courses" element={<CoursesPage />} />
            <Route path="/courses/:courseId" element={<CourseDetailsPage />} />
            <Route path="/signup" element={<SignUpPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/admission" element={<ProtectedRoute><AdmissionPage /></ProtectedRoute>} />
            <Route path="/dashboard" element={<ProtectedRoute><StudentDashboard /></ProtectedRoute>} />
            <Route path="/schedule" element={<ClassSchedulePage />} />
            <Route path="/classroom/:classId" element={<ProtectedRoute><ClassroomPage /></ProtectedRoute>} />
            <Route path="/mock-tests" element={<ProtectedRoute><MockTestsPage /></ProtectedRoute>} />
            <Route path="/mock-tests/:testId" element={<ProtectedRoute><MockTestRoute /></ProtectedRoute>} />
            <Route path="/results" element={<ProtectedRoute><ResultsPage /></ProtectedRoute>} />
            <Route path="/study-material-instructors" element={<StudyMaterialPage />} />
            <Route path="/contact-faq" element={<ContactFaqPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/payment" element={<ProtectedRoute><ApplicationDestination page="Fee payment" /></ProtectedRoute>} />
            <Route path="/receipt" element={<ProtectedRoute><ApplicationDestination page="Payment receipt" /></ProtectedRoute>} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </div>
        <Footer />
      </div>
    </SettingsContext.Provider>
  );
}

export default App;
