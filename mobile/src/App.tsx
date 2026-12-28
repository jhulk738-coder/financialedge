import { useEffect, useState } from "react";
import {
  Newspaper,
  TrendingUp,
  Radio,
  Bookmark,
  ArrowLeft,
  BookmarkCheck,
  MessageCircle,
  RefreshCw,
  Play,
  Mail,
  Phone,
  LogOut,
  User,
} from "lucide-react";
import {
  fetchCategoryPosts,
  fetchHomeData,
  fetchMarketsData,
  fetchPostDetail,
  formatShortDate,
  loginUser,
  registerUser,
  stripHtml,
} from "./api";
import type { AuthUser, FullPost, HomeData, MarketExchange, PostItem } from "./types";

type TabKey = "videos" | "today" | "markets" | "stream" | "saved";

function getYouTubeEmbedUrl(url: string): string | null {
  try {
    const u = new URL(url);
    let id = "";
    if (u.hostname.includes("youtu.be")) {
      id = u.pathname.slice(1);
    } else if (u.pathname.includes("/shorts/")) {
      id = u.pathname.split("/shorts/")[1]?.split("/")[0] || "";
    } else {
      id = u.searchParams.get("v") || "";
    }
    return id ? `https://www.youtube.com/embed/${id}?playsinline=1&rel=0` : null;
  } catch {
    return null;
  }
}

function getCloudinaryVideoThumbnail(url?: string | null): string | null {
  if (!url) return null;
  const match = url.match(/^(https?:\/\/res\.cloudinary\.com\/[^/]+\/video\/upload\/)(.+)$/i);
  if (!match) return null;
  const [, prefix, rest] = match;
  const withoutExt = rest.replace(/\.[a-z0-9]+(\?.*)?$/i, "");
  return `${prefix}so_0,f_auto,q_auto,w_800/${withoutExt}.jpg`;
}

const TICKERS = [
  { name: "NGX ASI", val: "104,285.40", chg: "+0.84%", up: true },
  { name: "USD/NGN", val: "1,542.00", chg: "-0.12%", up: false },
  { name: "BRENT", val: "$74.18", chg: "+1.15%", up: true },
  { name: "NGX 30", val: "3,892.10", chg: "+0.62%", up: true },
  { name: "BTC/USD", val: "$96,420", chg: "+2.30%", up: true },
];

const FALLBACK_IMG = "https://financialedge.com.ng/globe.svg";

export function App() {
  const [tab, setTab] = useState<TabKey>("videos");
  const [home, setHome] = useState<HomeData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Markets tab state
  const [selectedSector, setSelectedSector] = useState<string>("capital-market");
  const [sectorPosts, setSectorPosts] = useState<PostItem[]>([]);
  const [sectorLoading, setSectorLoading] = useState(false);

  // Reader state
  const [activeSlug, setActiveSlug] = useState<string | null>(null);
  const [article, setArticle] = useState<{ post: FullPost; related: PostItem[] } | null>(null);
  const [articleLoading, setArticleLoading] = useState(false);

  // Saved bookmarks
  const [saved, setSaved] = useState<PostItem[]>(() => {
    try {
      const raw = localStorage.getItem("fe_saved_posts");
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  // User Auth state (backed by Neon PostgreSQL)
  const [user, setUser] = useState<AuthUser | null>(() => {
    try {
      const raw = localStorage.getItem("fe_user");
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [authMode, setAuthMode] = useState<"signup" | "login">("signup");
  const [authName, setAuthName] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPhone, setAuthPhone] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Live Markets state (NGX, FMDQ, NASD, AFEX, LCFE)
  const [liveMarkets, setLiveMarkets] = useState<MarketExchange[]>([]);
  const [marketsUpdated, setMarketsUpdated] = useState<string>("");

  const loadMarkets = async () => {
    try {
      const data = await fetchMarketsData();
      setLiveMarkets(data.markets || []);
      setMarketsUpdated(new Date().toLocaleTimeString());
    } catch {
      // keep previous markets
    }
  };

  const loadHome = async (silent = false) => {
    if (!silent) {
      setLoading(true);
      setError(null);
    }
    try {
      const data = await fetchHomeData();
      setHome(data);
      if (data.sections.length > 0 && !selectedSector) {
        setSelectedSector(data.sections[0].slug);
      }
    } catch (e) {
      if (!silent) {
        setError(e instanceof Error ? e.message : "Failed to load news");
      }
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  };

  // All hooks MUST run unconditionally on every render (prevents black screen on sign up / sign out)
  useEffect(() => {
    loadMarkets();
    const timer = setInterval(loadMarkets, 8000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    loadHome(false);
    // Auto-refresh videos/news every 15s and whenever app returns to foreground
    const refreshTimer = setInterval(() => loadHome(true), 15000);
    const onFocus = () => loadHome(true);
    const onVisibility = () => {
      if (document.visibilityState === "visible") loadHome(true);
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      clearInterval(refreshTimer);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  // Immediately refresh videos when switching to Videos or Stream tab
  useEffect(() => {
    if (user && (tab === "videos" || tab === "stream")) {
      loadHome(true);
    }
  }, [user, tab]);

  useEffect(() => {
    if (!user || tab !== "markets" || !selectedSector) return;
    setSectorLoading(true);
    fetchCategoryPosts(selectedSector, 1)
      .then((res) => setSectorPosts(res.posts || []))
      .catch(() => setSectorPosts([]))
      .finally(() => setSectorLoading(false));
  }, [user, tab, selectedSector]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const phone = authPhone.trim();
    const email = authEmail.trim().toLowerCase();
    const name = authName.trim();
    if (!phone || !authPassword || (authMode === "signup" && (!name || !email))) {
      setAuthError("Please fill in all required fields.");
      return;
    }

    setAuthLoading(true);
    try {
      const nextUser =
        authMode === "signup"
          ? await registerUser(name, email, phone, authPassword)
          : await loginUser(phone, authPassword);
      setUser(nextUser);
      try {
        localStorage.setItem("fe_user", JSON.stringify(nextUser));
      } catch {
        // ignore storage errors
      }
      setAuthName("");
      setAuthEmail("");
      setAuthPhone("");
      setAuthPassword("");
      setAuthError(null);
      setTab("videos");
      loadHome(true);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : "Authentication failed. Please try again."
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = () => {
    setActiveSlug(null);
    setArticle(null);
    setAuthError(null);
    setUser(null);
    try {
      localStorage.removeItem("fe_user");
    } catch {
      // ignore storage errors
    }
  };

  if (!user) {
    return (
      <div
        style={{
          minHeight: "100vh",
          background: "linear-gradient(160deg, #050b14 0%, #0b1e3b 55%, #000000 100%)",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "48px 24px 36px",
          color: "#ffffff",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <img
            src="/app-icon.png"
            alt="FinancialEDGE"
            style={{ width: 44, height: 44, borderRadius: 10, objectFit: "cover" }}
          />
          <div>
            <div style={{ fontSize: 28, fontWeight: 900, letterSpacing: "-0.03em" }}>
              Financial<span style={{ color: "var(--accent)" }}>EDGE</span>
            </div>
            <p style={{ color: "var(--muted)", fontSize: 13, marginTop: 2, marginBottom: 0 }}>
              Sustaining Stakeholders Relations
            </p>
          </div>
        </div>

        <div>
          <span className="tiktok-badge" style={{ marginBottom: 12 }}>
            Nigeria&apos;s Premier Financial Terminal
          </span>
          <h1 style={{ fontSize: 30, fontWeight: 900, lineHeight: 1.15, margin: "0 0 12px" }}>
            Real-Time Markets, News &amp; Live Video
          </h1>
          <p style={{ color: "var(--muted)", fontSize: 15, lineHeight: 1.5, margin: 0 }}>
            Track NGX, FMDQ, NASD, AFEX &amp; LCFE live, watch breaking market streams, and read
            in-depth analysis.
          </p>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {/* Sign Up / Log In Toggle */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              background: "rgba(255,255,255,0.08)",
              borderRadius: 10,
              padding: 4,
              gap: 4,
            }}
          >
            <button
              type="button"
              onClick={() => {
                setAuthMode("signup");
                setAuthError(null);
              }}
              style={{
                padding: "9px 12px",
                borderRadius: 8,
                border: "none",
                background: authMode === "signup" ? "var(--accent)" : "transparent",
                color: "#ffffff",
                fontWeight: 700,
                fontSize: 14,
                cursor: "pointer",
              }}
            >
              Sign Up
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode("login");
                setAuthError(null);
              }}
              style={{
                padding: "9px 12px",
                borderRadius: 8,
                border: "none",
                background: authMode === "login" ? "var(--accent)" : "transparent",
                color: "#ffffff",
                fontWeight: 700,
                fontSize: 14,
                cursor: "pointer",
              }}
            >
              Log In
            </button>
          </div>

          <form
            onSubmit={handleAuthSubmit}
            style={{ display: "flex", flexDirection: "column", gap: 10 }}
          >
            {authMode === "signup" && (
              <>
                <input
                  type="text"
                  placeholder="Username"
                  value={authName}
                  onChange={(e) => setAuthName(e.target.value)}
                  required
                  style={{
                    padding: "12px 14px",
                    borderRadius: 10,
                    border: "1px solid rgba(255,255,255,0.2)",
                    background: "rgba(255,255,255,0.08)",
                    color: "#ffffff",
                    fontSize: 14,
                  }}
                />
                <input
                  type="email"
                  placeholder="Email Address"
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  required
                  style={{
                    padding: "12px 14px",
                    borderRadius: 10,
                    border: "1px solid rgba(255,255,255,0.2)",
                    background: "rgba(255,255,255,0.08)",
                    color: "#ffffff",
                    fontSize: 14,
                  }}
                />
              </>
            )}
            <input
              type={authMode === "signup" ? "tel" : "text"}
              placeholder={authMode === "signup" ? "Phone Number" : "Phone Number or Email"}
              value={authPhone}
              onChange={(e) => setAuthPhone(e.target.value)}
              required
              style={{
                padding: "12px 14px",
                borderRadius: 10,
                border: "1px solid rgba(255,255,255,0.2)",
                background: "rgba(255,255,255,0.08)",
                color: "#ffffff",
                fontSize: 14,
              }}
            />
            <input
              type="password"
              placeholder="Password"
              value={authPassword}
              onChange={(e) => setAuthPassword(e.target.value)}
              required
              minLength={4}
              style={{
                padding: "12px 14px",
                borderRadius: 10,
                border: "1px solid rgba(255,255,255,0.2)",
                background: "rgba(255,255,255,0.08)",
                color: "#ffffff",
                fontSize: 14,
              }}
            />
            {authError && (
              <div
                style={{
                  background: "rgba(239,68,68,0.16)",
                  border: "1px solid rgba(239,68,68,0.6)",
                  color: "#fca5a5",
                  padding: "10px 12px",
                  borderRadius: 8,
                  fontSize: 13,
                }}
              >
                {authError}
              </div>
            )}
            <button
              type="submit"
              disabled={authLoading}
              style={{
                width: "100%",
                padding: "14px 20px",
                borderRadius: 12,
                border: "none",
                background: "var(--accent)",
                color: "#ffffff",
                fontSize: 15,
                fontWeight: 700,
                cursor: authLoading ? "not-allowed" : "pointer",
                opacity: authLoading ? 0.7 : 1,
              }}
            >
              {authLoading
                ? authMode === "signup"
                  ? "Creating account..."
                  : "Logging in..."
                : authMode === "signup"
                ? "Create Account"
                : "Log In"}
            </button>
          </form>
          <button
            type="button"
            onClick={() => {
              const guest: AuthUser = { name: "Guest", email: "Guest Reader" };
              setUser(guest);
              try {
                localStorage.setItem("fe_user", JSON.stringify(guest));
              } catch {
                // ignore
              }
            }}
            style={{
              width: "100%",
              padding: "12px 20px",
              borderRadius: 12,
              border: "1px solid var(--border)",
              background: "transparent",
              color: "var(--muted)",
              fontSize: 14,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Continue as Guest
          </button>
        </div>
      </div>
    );
  }

  const openArticle = async (slug: string) => {
    setActiveSlug(slug);
    setArticleLoading(true);
    setArticle(null);
    try {
      const data = await fetchPostDetail(slug);
      setArticle(data);
    } catch {
      setArticle(null);
    } finally {
      setArticleLoading(false);
    }
  };

  const toggleSave = (item: PostItem) => {
    setSaved((prev) => {
      const exists = prev.some((p) => p.slug === item.slug);
      const next = exists ? prev.filter((p) => p.slug !== item.slug) : [item, ...prev];
      try {
        localStorage.setItem("fe_saved_posts", JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const isSaved = (slug: string) => saved.some((p) => p.slug === slug);

  return (
    <div className="app-shell">
      {/* Top Bloomberg-style Header + Scrolling Ticker (shown on all tabs including Videos) */}
      <header className="top-header">
        <div className="brand-bar">
          <div className="brand-title">
            <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
              <img
                src="/app-icon.png"
                alt="FinancialEDGE"
                style={{ width: 26, height: 26, borderRadius: 6, objectFit: "cover" }}
              />
              Financial<span>EDGE</span>
            </span>
          </div>
          <div className="live-pill">
            <span className="live-dot" />
            Live
          </div>
        </div>
        <div className="ticker-strip" aria-label="Market Ticker">
          <div className="ticker-track">
            {[...TICKERS, ...TICKERS].map((t, idx) => (
              <div key={`${t.name}-${idx}`} className="ticker-item">
                <span className="ticker-name">{t.name}</span>
                <span className="ticker-val">{t.val}</span>
                <span className={t.up ? "ticker-up" : "ticker-down"}>{t.chg}</span>
              </div>
            ))}
          </div>
        </div>
      </header>

      {/* TikTok-style Videos Landing Feed */}
      {tab === "videos" && (
        <div className="tiktok-feed">
          {loading && !home ? (
            <div className="tiktok-slide" style={{ color: "var(--muted)" }}>
              Loading FinancialEDGE Videos...
            </div>
          ) : home && home.videos.length > 0 ? (
            home.videos.map((v) => {
              const embedUrl = getYouTubeEmbedUrl(v.youtubeUrl);
              return (
                <div key={v.id} className="tiktok-slide">
                  {embedUrl ? (
                    <iframe
                      src={embedUrl}
                      title={v.title}
                      className="tiktok-iframe"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  ) : v.youtubeUrl ? (
                    (() => {
                      const videoSrc = v.youtubeUrl.startsWith("/")
                        ? `https://financialedge.com.ng${v.youtubeUrl}`
                        : v.youtubeUrl;
                      const posterUrl =
                        v.thumbnailUrl || getCloudinaryVideoThumbnail(videoSrc) || undefined;
                      return (
                        <video
                          src={videoSrc}
                          poster={posterUrl}
                          controls
                          playsInline
                          preload="metadata"
                          className="tiktok-iframe"
                          style={{ objectFit: "contain", background: "#000" }}
                        />
                      );
                    })()
                  ) : (
                    <div style={{ color: "var(--muted)", padding: 24, textAlign: "center" }}>
                      {v.title}
                    </div>
                  )}
                  <div className="tiktok-overlay">
                    <span className="tiktok-badge">FinancialEDGE TV</span>
                    <h2 className="tiktok-title">{v.title}</h2>
                    <button className="tiktok-cta" onClick={() => setTab("today")}>
                      Read Market News →
                    </button>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="tiktok-slide" style={{ flexDirection: "column", gap: 16, padding: 24, textAlign: "center" }}>
              <Play size={48} color="var(--accent)" />
              <div style={{ fontSize: 18, fontWeight: 700 }}>No videos uploaded yet</div>
              <button className="tiktok-cta" onClick={() => setTab("today")}>
                Go to Market News →
              </button>
            </div>
          )}
        </div>
      )}

      {/* Main Content */}
      {tab !== "videos" && (
      <main className="main-content">
        {loading && !home ? (
          <div style={{ padding: "48px 0", textAlign: "center", color: "var(--muted)" }}>
            Loading FinancialEDGE...
          </div>
        ) : error && !home ? (
          <div style={{ padding: "48px 16px", textAlign: "center" }}>
            <p style={{ color: "var(--red)", marginBottom: 12 }}>Could not connect: {error}</p>
            <button className="icon-btn" onClick={loadHome}>
              <RefreshCw size={14} /> Retry
            </button>
          </div>
        ) : (
          <>
            {/* TODAY TAB */}
            {tab === "today" && home && (
              <div>
                {home.categoryBlocks.map((block) => {
                  const [lead, ...rest] = block.posts;
                  if (!lead) return null;
                  const secondary = rest.slice(0, 4);
                  return (
                    <section key={block.slug} style={{ marginBottom: 28 }}>
                      <div className="section-header">
                        <div className="section-title">
                          <span className="section-bar" />
                          {block.section}
                        </div>
                      </div>

                      <div className="lead-card" onClick={() => openArticle(lead.slug)}>
                        <div className="lead-image-wrap">
                          <img
                            src={lead.featuredImage || FALLBACK_IMG}
                            alt={lead.title}
                            loading="lazy"
                          />
                          <span className="category-badge">{block.section}</span>
                        </div>
                        <h2 className="lead-title">{lead.title}</h2>
                        {lead.description && (
                          <p className="lead-excerpt">{stripHtml(lead.description)}</p>
                        )}
                        <div className="meta-line">
                          {lead.author ? `${lead.author} | ` : ""}
                          {formatShortDate(lead.publishedAt)}
                        </div>
                      </div>

                      {secondary.length > 0 && (
                        <div className="news-grid">
                          {secondary.map((post) => (
                            <div
                              key={post.slug}
                              className="grid-card"
                              onClick={() => openArticle(post.slug)}
                            >
                              <div className="grid-image-wrap">
                                <img
                                  src={post.featuredImage || FALLBACK_IMG}
                                  alt={post.title}
                                  loading="lazy"
                                />
                              </div>
                              <h3 className="grid-title">{post.title}</h3>
                              <span className="meta-line">{formatShortDate(post.publishedAt)}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </section>
                  );
                })}
              </div>
            )}

            {/* MARKETS TAB */}
            {tab === "markets" && home && (
              <div>
                {/* Live 5-Exchange Market Board (NGX, FMDQ, NASD, AFEX, LCFE) */}
                {liveMarkets.length > 0 && (
                  <div style={{ marginBottom: 20 }}>
                    <div className="section-header" style={{ marginBottom: 10 }}>
                      <div className="section-title">
                        <span className="section-bar" />
                        Live Nigerian Markets
                      </div>
                      <span style={{ fontSize: 11, color: "var(--green)", fontWeight: 700 }}>
                        ● LIVE {marketsUpdated}
                      </span>
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                      {liveMarkets.map((mkt) => (
                        <div
                          key={mkt.exchange}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            background: "var(--surface)",
                            border: "1px solid var(--border)",
                            borderRadius: 8,
                            overflow: "hidden",
                          }}
                        >
                          <div
                            style={{
                              background: mkt.color,
                              color: "#ffffff",
                              fontWeight: 900,
                              fontSize: 12,
                              padding: "12px 10px",
                              minWidth: 64,
                              textAlign: "center",
                            }}
                          >
                            {mkt.exchange}
                          </div>
                          <div
                            style={{
                              display: "flex",
                              flex: 1,
                              justifyContent: "space-around",
                              padding: "8px 10px",
                              gap: 8,
                            }}
                          >
                            {mkt.indices.map((idx) => (
                              <div key={idx.symbol} style={{ fontSize: 12 }}>
                                <div style={{ color: "var(--muted)", fontWeight: 700, fontSize: 10 }}>
                                  {idx.symbol}
                                </div>
                                <div style={{ fontWeight: 800, color: "var(--text)" }}>
                                  {idx.value.toLocaleString()}
                                </div>
                                <div
                                  style={{
                                    fontSize: 11,
                                    fontWeight: 700,
                                    color: idx.change >= 0 ? "var(--green)" : "var(--red)",
                                  }}
                                >
                                  {idx.change >= 0 ? "▲" : "▼"} {Math.abs(idx.change).toFixed(2)}%
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="pills-row">
                  {home.sections.slice(0, 10).map((s) => (
                    <button
                      key={s.slug}
                      className={`pill-btn ${selectedSector === s.slug ? "active" : ""}`}
                      onClick={() => setSelectedSector(s.slug)}
                    >
                      {s.section}
                    </button>
                  ))}
                </div>

                {sectorLoading ? (
                  <div style={{ padding: "32px 0", textAlign: "center", color: "var(--muted)" }}>
                    Loading sector news...
                  </div>
                ) : (
                  <>
                    {sectorPosts[0] && (
                      <div className="lead-card" onClick={() => openArticle(sectorPosts[0].slug)}>
                        <div className="lead-image-wrap">
                          <img
                            src={sectorPosts[0].featuredImage || FALLBACK_IMG}
                            alt={sectorPosts[0].title}
                          />
                          <span className="category-badge">
                            {sectorPosts[0].section || selectedSector}
                          </span>
                        </div>
                        <h2 className="lead-title">{sectorPosts[0].title}</h2>
                        {sectorPosts[0].description && (
                          <p className="lead-excerpt">{stripHtml(sectorPosts[0].description)}</p>
                        )}
                        <div className="meta-line">
                          {formatShortDate(sectorPosts[0].publishedAt)}
                        </div>
                      </div>
                    )}
                    <div className="news-grid">
                      {sectorPosts.slice(1).map((post) => (
                        <div
                          key={post.slug}
                          className="grid-card"
                          onClick={() => openArticle(post.slug)}
                        >
                          <div className="grid-image-wrap">
                            <img
                              src={post.featuredImage || FALLBACK_IMG}
                              alt={post.title}
                              loading="lazy"
                            />
                          </div>
                          <h3 className="grid-title">{post.title}</h3>
                          <span className="meta-line">{formatShortDate(post.publishedAt)}</span>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* STREAM TAB (Admin-uploaded Videos & Streams only) */}
            {tab === "stream" && home && (
              <div>
                <div className="section-header">
                  <div className="section-title">
                    <span className="section-bar" style={{ background: "var(--bloomberg-orange)" }} />
                    Live Video Stream
                  </div>
                </div>
                {home.videos.length === 0 ? (
                  <p style={{ color: "var(--muted)", fontSize: 14 }}>
                    No streams or videos uploaded from the admin portal yet.
                  </p>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                    {home.videos.map((v) => {
                      const embedUrl = getYouTubeEmbedUrl(v.youtubeUrl);
                      return (
                        <div
                          key={v.id}
                          style={{
                            background: "var(--surface)",
                            border: "1px solid var(--border)",
                            borderRadius: 10,
                            overflow: "hidden",
                          }}
                        >
                          {embedUrl ? (
                            <div style={{ position: "relative", width: "100%", aspectRatio: "16 / 9" }}>
                              <iframe
                                src={embedUrl}
                                title={v.title}
                                style={{ width: "100%", height: "100%", border: "none" }}
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                allowFullScreen
                              />
                            </div>
                          ) : v.youtubeUrl ? (
                            (() => {
                              const videoSrc = v.youtubeUrl.startsWith("/")
                                ? `https://financialedge.com.ng${v.youtubeUrl}`
                                : v.youtubeUrl;
                              const posterUrl =
                                v.thumbnailUrl || getCloudinaryVideoThumbnail(videoSrc) || undefined;
                              return (
                                <div style={{ position: "relative", width: "100%", aspectRatio: "16 / 9", background: "#000" }}>
                                  <video
                                    src={videoSrc}
                                    poster={posterUrl}
                                    controls
                                    playsInline
                                    preload="metadata"
                                    style={{ width: "100%", height: "100%", objectFit: "contain" }}
                                  />
                                </div>
                              );
                            })()
                          ) : null}
                          <div style={{ padding: 14 }}>
                            <span className="tiktok-badge" style={{ marginBottom: 6 }}>
                              Admin Stream
                            </span>
                            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, lineHeight: 1.35 }}>
                              {v.title}
                            </h3>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* SAVED / MORE TAB */}
            {tab === "saved" && (
              <div>
                <div className="section-header">
                  <div className="section-title">
                    <span className="section-bar" />
                    Saved Stories ({saved.length})
                  </div>
                </div>

                {saved.length === 0 ? (
                  <p style={{ color: "var(--muted)", fontSize: 14, marginBottom: 24 }}>
                    Tap the bookmark icon on any article to save it for offline reading.
                  </p>
                ) : (
                  <div className="news-grid">
                    {saved.map((post) => (
                      <div
                        key={post.slug}
                        className="grid-card"
                        onClick={() => openArticle(post.slug)}
                      >
                        <div className="grid-image-wrap">
                          <img src={post.featuredImage || FALLBACK_IMG} alt={post.title} />
                        </div>
                        <h3 className="grid-title">{post.title}</h3>
                        <span className="meta-line">{formatShortDate(post.publishedAt)}</span>
                      </div>
                    ))}
                  </div>
                )}

                <a
                  href="https://wa.me/2348028894929"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="whatsapp-card"
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 15 }}>Chat with FinancialEDGE</div>
                    <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>
                      WhatsApp Desk: +234 802 889 4929
                    </div>
                  </div>
                  <MessageCircle size={24} color="#25D366" />
                </a>

                <div
                  style={{
                    marginTop: 20,
                    background: "var(--surface)",
                    border: "1px solid var(--border)",
                    borderRadius: 16,
                    overflow: "hidden",
                  }}
                >
                  {/* Profile Banner */}
                  <div
                    style={{
                      background: "linear-gradient(135deg, #0b1e3b 0%, #1a73e8 100%)",
                      padding: "20px 18px 18px",
                      display: "flex",
                      alignItems: "center",
                      gap: 14,
                    }}
                  >
                    <div
                      style={{
                        width: 56,
                        height: 56,
                        borderRadius: "50%",
                        background: "rgba(255,255,255,0.18)",
                        border: "2px solid rgba(255,255,255,0.45)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "#ffffff",
                        fontWeight: 900,
                        fontSize: 22,
                        flexShrink: 0,
                      }}
                    >
                      {user.name && user.name !== "Guest" ? (
                        user.name.trim().charAt(0).toUpperCase()
                      ) : (
                        <User size={24} />
                      )}
                    </div>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div
                        style={{
                          fontSize: 18,
                          fontWeight: 800,
                          color: "#ffffff",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {user.name}
                      </div>
                      <span
                        style={{
                          display: "inline-block",
                          marginTop: 4,
                          fontSize: 11,
                          fontWeight: 700,
                          textTransform: "uppercase",
                          letterSpacing: "0.06em",
                          color: "#ffffff",
                          background:
                            user.name === "Guest"
                              ? "rgba(255,255,255,0.2)"
                              : "rgba(34,197,94,0.3)",
                          border: "1px solid rgba(255,255,255,0.25)",
                          padding: "2px 9px",
                          borderRadius: 999,
                        }}
                      >
                        {user.name === "Guest" ? "Guest Reader" : "Verified Member"}
                      </span>
                    </div>
                  </div>

                  {/* Stats Row */}
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      borderBottom: "1px solid var(--border)",
                    }}
                  >
                    <div
                      style={{
                        padding: "12px 16px",
                        textAlign: "center",
                        borderRight: "1px solid var(--border)",
                      }}
                    >
                      <div style={{ fontSize: 18, fontWeight: 800, color: "var(--text)" }}>
                        {saved.length}
                      </div>
                      <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 2 }}>
                        Saved Stories
                      </div>
                    </div>
                    <div style={{ padding: "12px 16px", textAlign: "center" }}>
                      <div style={{ fontSize: 18, fontWeight: 800, color: "var(--green)" }}>
                        Active
                      </div>
                      <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 2 }}>
                        Account Status
                      </div>
                    </div>
                  </div>

                  {/* Contact Details */}
                  <div style={{ padding: "14px 16px", display: "flex", flexDirection: "column", gap: 10 }}>
                    {user.email && user.email !== "Guest Reader" && (
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 10,
                          fontSize: 13,
                          color: "var(--text)",
                          background: "var(--surface-2)",
                          padding: "10px 12px",
                          borderRadius: 10,
                        }}
                      >
                        <Mail size={16} color="var(--accent)" />
                        <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          {user.email}
                        </span>
                      </div>
                    )}
                    {user.phone && (
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 10,
                          fontSize: 13,
                          color: "var(--text)",
                          background: "var(--surface-2)",
                          padding: "10px 12px",
                          borderRadius: 10,
                        }}
                      >
                        <Phone size={16} color="var(--accent)" />
                        <span>{user.phone}</span>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={handleSignOut}
                      style={{
                        marginTop: 4,
                        width: "100%",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 8,
                        padding: "11px 16px",
                        borderRadius: 10,
                        border: user.name === "Guest" ? "none" : "1px solid rgba(239,68,68,0.4)",
                        background:
                          user.name === "Guest"
                            ? "var(--accent)"
                            : "rgba(239,68,68,0.12)",
                        color: user.name === "Guest" ? "#ffffff" : "#f87171",
                        fontSize: 14,
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      <LogOut size={16} />
                      {user.name === "Guest" ? "Sign In / Create Account" : "Sign Out"}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </main>
      )}

      {/* Bottom Navigation */}
      <nav className="bottom-nav">
        <button className={`nav-btn ${tab === "videos" ? "active" : ""}`} onClick={() => setTab("videos")}>
          <Play size={20} />
          <span>Videos</span>
        </button>
        <button className={`nav-btn ${tab === "today" ? "active" : ""}`} onClick={() => setTab("today")}>
          <Newspaper size={20} />
          <span>Today</span>
        </button>
        <button className={`nav-btn ${tab === "markets" ? "active" : ""}`} onClick={() => setTab("markets")}>
          <TrendingUp size={20} />
          <span>Markets</span>
        </button>
        <button className={`nav-btn ${tab === "stream" ? "active" : ""}`} onClick={() => setTab("stream")}>
          <Radio size={20} />
          <span>Stream</span>
        </button>
        <button className={`nav-btn ${tab === "saved" ? "active" : ""}`} onClick={() => setTab("saved")}>
          <Bookmark size={20} />
          <span>Saved</span>
        </button>
      </nav>

      {/* Article Reader Overlay */}
      {activeSlug && (
        <div className="reader-overlay">
          <div className="reader-topbar">
            <button className="icon-btn" onClick={() => setActiveSlug(null)}>
              <ArrowLeft size={16} /> Back
            </button>
            {article?.post && (
              <button className="icon-btn" onClick={() => toggleSave(article.post)}>
                {isSaved(article.post.slug) ? (
                  <>
                    <BookmarkCheck size={16} color="var(--accent)" /> Saved
                  </>
                ) : (
                  <>
                    <Bookmark size={16} /> Save
                  </>
                )}
              </button>
            )}
          </div>

          <div className="reader-content">
            {articleLoading ? (
              <div style={{ padding: "48px 0", textAlign: "center", color: "var(--muted)" }}>
                Loading article...
              </div>
            ) : article?.post ? (
              <>
                {article.post.featuredImage && (
                  <img
                    src={article.post.featuredImage}
                    alt={article.post.title}
                    className="reader-hero"
                  />
                )}
                {article.post.section && (
                  <span
                    style={{
                      display: "inline-block",
                      background: "var(--accent)",
                      color: "#fff",
                      fontSize: 11,
                      fontWeight: 700,
                      padding: "4px 10px",
                      borderRadius: 4,
                      marginBottom: 10,
                    }}
                  >
                    {article.post.section}
                  </span>
                )}
                <h1 style={{ fontSize: 24, fontWeight: 800, lineHeight: 1.25, margin: "0 0 10px" }}>
                  {article.post.title}
                </h1>
                <div className="meta-line" style={{ marginBottom: 20 }}>
                  {article.post.author ? `${article.post.author} | ` : ""}
                  {formatShortDate(article.post.publishedAt)}
                </div>
                <div
                  className="reader-html"
                  dangerouslySetInnerHTML={{
                    __html:
                      article.post.contentHtml ||
                      article.post.html ||
                      article.post.content ||
                      article.post.description ||
                      "",
                  }}
                />
              </>
            ) : (
              <div style={{ padding: "48px 0", textAlign: "center", color: "var(--muted)" }}>
                Unable to load this article.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
