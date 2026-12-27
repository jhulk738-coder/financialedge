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
} from "lucide-react";
import {
  fetchCategoryPosts,
  fetchHomeData,
  fetchPostDetail,
  formatShortDate,
  stripHtml,
} from "./api";
import type { FullPost, HomeData, PostItem } from "./types";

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

  // User Sign Up state
  const [user, setUser] = useState<{ name: string; email: string } | null>(() => {
    try {
      const raw = localStorage.getItem("fe_user");
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [authName, setAuthName] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");

  const loadHome = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchHomeData();
      setHome(data);
      if (data.sections.length > 0 && !selectedSector) {
        setSelectedSector(data.sections[0].slug);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load news");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHome();
  }, []);

  useEffect(() => {
    if (tab !== "markets" || !selectedSector) return;
    setSectorLoading(true);
    fetchCategoryPosts(selectedSector, 1)
      .then((res) => setSectorPosts(res.posts || []))
      .catch(() => setSectorPosts([]))
      .finally(() => setSectorLoading(false));
  }, [tab, selectedSector]);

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
      {/* Top Bloomberg-style Header + Ticker (hidden on full-screen Videos landing) */}
      {tab !== "videos" && (
        <header className="top-header">
          <div className="brand-bar">
            <div className="brand-title">
              Financial<span>EDGE</span>
            </div>
            <div className="live-pill">
              <span className="live-dot" />
              Live
            </div>
          </div>
          <div className="ticker-strip">
            {TICKERS.map((t) => (
              <div key={t.name} className="ticker-item">
                <span className="ticker-name">{t.name}</span>
                <span className="ticker-val">{t.val}</span>
                <span className={t.up ? "ticker-up" : "ticker-down"}>{t.chg}</span>
              </div>
            ))}
          </div>
        </header>
      )}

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

            {/* STREAM TAB */}
            {tab === "stream" && home && (
              <div>
                <div className="section-header">
                  <div className="section-title">
                    <span className="section-bar" style={{ background: "var(--bloomberg-orange)" }} />
                    Live News Stream
                  </div>
                </div>
                <div className="stream-list">
                  {(home.streamPosts.length > 0 ? home.streamPosts : home.latestPosts).map((post) => (
                    <div
                      key={post.slug}
                      className="stream-item"
                      onClick={() => openArticle(post.slug)}
                    >
                      <div className="stream-time">{formatShortDate(post.publishedAt)}</div>
                      <div className="stream-body">
                        {post.section && <div className="stream-cat">{post.section}</div>}
                        <h3 className="stream-title">{post.title}</h3>
                      </div>
                    </div>
                  ))}
                </div>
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
                    borderRadius: 10,
                    padding: 16,
                  }}
                >
                  <div style={{ fontWeight: 800, fontSize: 16, marginBottom: 8 }}>
                    {user ? `Welcome, ${user.name}` : "Create FinancialEDGE Account"}
                  </div>
                  {user ? (
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ fontSize: 13, color: "var(--muted)" }}>{user.email}</span>
                      <button
                        className="icon-btn"
                        onClick={() => {
                          setUser(null);
                          localStorage.removeItem("fe_user");
                        }}
                      >
                        Sign Out
                      </button>
                    </div>
                  ) : (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!authName.trim() || !authEmail.trim() || !authPassword.trim()) return;
                        const nextUser = { name: authName.trim(), email: authEmail.trim() };
                        setUser(nextUser);
                        localStorage.setItem("fe_user", JSON.stringify(nextUser));
                        setAuthName("");
                        setAuthEmail("");
                        setAuthPassword("");
                      }}
                      style={{ display: "flex", flexDirection: "column", gap: 10 }}
                    >
                      <input
                        type="text"
                        placeholder="Full Name"
                        value={authName}
                        onChange={(e) => setAuthName(e.target.value)}
                        required
                        style={{
                          padding: "10px 12px",
                          borderRadius: 8,
                          border: "1px solid var(--border)",
                          background: "var(--surface-2)",
                          color: "var(--text)",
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
                          padding: "10px 12px",
                          borderRadius: 8,
                          border: "1px solid var(--border)",
                          background: "var(--surface-2)",
                          color: "var(--text)",
                          fontSize: 14,
                        }}
                      />
                      <input
                        type="password"
                        placeholder="Password"
                        value={authPassword}
                        onChange={(e) => setAuthPassword(e.target.value)}
                        required
                        style={{
                          padding: "10px 12px",
                          borderRadius: 8,
                          border: "1px solid var(--border)",
                          background: "var(--surface-2)",
                          color: "var(--text)",
                          fontSize: 14,
                        }}
                      />
                      <button
                        type="submit"
                        className="tiktok-cta"
                        style={{ justifyContent: "center", padding: "11px 16px" }}
                      >
                        Sign Up
                      </button>
                    </form>
                  )}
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
                  dangerouslySetInnerHTML={{ __html: article.post.contentHtml || "" }}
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
