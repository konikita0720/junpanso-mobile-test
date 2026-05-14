import Sidebar from "../components/Sidebar";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./ListPage.css";

const voteOptions = [
  "100:0",
  "90:10",
  "80:20",
  "70:30",
  "60:40",
  "50:50",
  "40:60",
  "30:70",
  "20:80",
  "10:90",
  "0:100",
];

function getPostVideos(post) {
  if (post.videos?.length) return post.videos;
  if (post.videoUrls?.length) {
    return post.videoUrls.map((url, index) => ({
      id: `${post.id}-${index}`,
      name: `영상 ${index + 1}`,
      url,
    }));
  }
  return post.videoUrl
    ? [{ id: `${post.id}-0`, name: "대표 영상", url: post.videoUrl }]
    : [];
}

function getPostLikeCount(post) {
  return Array.isArray(post.likes) ? post.likes.length : 0;
}

function getAvatarText(nickname) {
  const clean = (nickname || "익명").trim();
  return clean.slice(0, 1).toUpperCase();
}

function ListPage() {
  const [posts, setPosts] = useState([]);
  const [searchText, setSearchText] = useState("");
  const [searchType, setSearchType] = useState("titleDescription");
  const [centerPostId, setCenterPostId] = useState(null);
  const navigate = useNavigate();
  const videoRefs = useRef({});
  const cardRefs = useRef({});

  useEffect(() => {
    const savedPosts = JSON.parse(localStorage.getItem("posts")) || [];
    setPosts(savedPosts);
  }, []);

  const getVotes = (post) => {
    return (
      post.votes ||
      voteOptions.reduce((acc, option) => {
        acc[option] = 0;
        return acc;
      }, {})
    );
  };

  const filteredPosts = posts.filter((post) => {
    const keyword = searchText.trim().toLowerCase();

    if (!keyword) return true;

    const title = (post.title || "").toLowerCase();
    const description = (post.description || "").toLowerCase();
    const nickname = (post.nickname || "").toLowerCase();

    if (searchType === "title") return title.includes(keyword);
    if (searchType === "description") return description.includes(keyword);
    if (searchType === "nickname") return nickname.includes(keyword);

    return title.includes(keyword) || description.includes(keyword);
  });

  const popularPosts = [...posts]
    .filter((post) => getPostLikeCount(post) > 0)
    .sort((a, b) => getPostLikeCount(b) - getPostLikeCount(a))
    .slice(0, 2);

  useEffect(() => {
    const pickCenterPost = () => {
      let bestPostId = null;
      let bestDistance = Infinity;
      const viewportCenter = window.innerHeight / 2;

      filteredPosts.forEach((post) => {
        const card = cardRefs.current[post.id];
        if (!card) return;

        const rect = card.getBoundingClientRect();
        const visible = rect.bottom > 120 && rect.top < window.innerHeight - 80;
        if (!visible) return;

        const cardCenter = rect.top + rect.height / 2;
        const distance = Math.abs(cardCenter - viewportCenter);

        if (distance < bestDistance) {
          bestDistance = distance;
          bestPostId = post.id;
        }
      });

      setCenterPostId(bestPostId);
    };

    pickCenterPost();
    window.addEventListener("scroll", pickCenterPost, { passive: true });
    window.addEventListener("resize", pickCenterPost);

    return () => {
      window.removeEventListener("scroll", pickCenterPost);
      window.removeEventListener("resize", pickCenterPost);
    };
  }, [filteredPosts]);

  useEffect(() => {
    Object.entries(videoRefs.current).forEach(([postId, video]) => {
      if (!video) return;

      if (String(postId) === String(centerPostId)) {
        video.muted = true;
        video.play().catch(() => {});
      } else {
        video.pause();
        video.currentTime = 0;
      }
    });
  }, [centerPostId, filteredPosts]);

  return (
    <div className="layout">
      <Sidebar />

      <main className="main-content">
        <div className="page">
          <div className="header">
            <h1>블박 투표</h1>
          </div>

          {popularPosts.length > 0 ? (
            <section className="popular-posts-box">
              <div className="popular-posts-header">
                <strong>좋아요 많은 글</strong>
                <span>상위 {popularPosts.length}개</span>
              </div>
              <div className="popular-posts-list">
                {popularPosts.map((post, index) => (
                  <Link to={`/post/${post.id}`} className="popular-post-card" key={post.id}>
                    <span className="popular-rank">{index + 1}</span>
                    <div>
                      <strong>{post.title}</strong>
                      <p>좋아요 {getPostLikeCount(post)}개 · 작성자 {post.nickname || "익명"}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          ) : null}

          <div
            style={{
              display: "flex",
              gap: "8px",
              marginBottom: "20px",
            }}
          >
            <select
              value={searchType}
              onChange={(e) => setSearchType(e.target.value)}
              style={{
                padding: "10px",
                borderRadius: "10px",
                border: "1px solid #ddd",
              }}
            >
              <option value="titleDescription">제목 + 본문</option>
              <option value="title">제목만</option>
              <option value="description">본문만</option>
              <option value="nickname">작성자</option>
            </select>

            <input
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="검색어를 입력하세요"
              style={{
                flex: 1,
                padding: "10px 12px",
                borderRadius: "10px",
                border: "1px solid #ddd",
                fontSize: "15px",
              }}
            />
          </div>

          <div className="list">
            {posts.length === 0 ? (
              <p className="empty">아직 게시글이 없음</p>
            ) : filteredPosts.length === 0 ? (
              <p className="empty">검색 결과가 없습니다.</p>
            ) : (
              filteredPosts.map((post) => {
                const votes = getVotes(post);
                const total = Object.values(votes).reduce(
                  (sum, count) => sum + count,
                  0
                );
                const topVotes = Object.entries(votes)
                  .sort((a, b) => b[1] - a[1])
                  .slice(0, 3);
                const videos = getPostVideos(post);
                const representativeVideo = videos[0];
                const isCenter = String(centerPostId) === String(post.id);

                return (
                  <Link
                    to={`/post/${post.id}`}
                    className="card-link"
                    key={post.id}
                    ref={(node) => {
                      if (node) cardRefs.current[post.id] = node;
                    }}
                  >
                    <div className={`card ${isCenter ? "center-card" : ""}`}>
                      <div className="list-video-frame">
                        <button
                          type="button"
                          className="list-author-overlay"
                          onClick={(event) => {
                            event.preventDefault();
                            event.stopPropagation();
                            if (post.userId) navigate(`/profile/${post.userId}`);
                          }}
                        >
                          <span className="list-author-avatar">{getAvatarText(post.nickname)}</span>
                          <strong>{post.nickname || "익명"}</strong>
                        </button>
                        {representativeVideo ? (
                          <video
                            ref={(node) => {
                              if (node) videoRefs.current[post.id] = node;
                            }}
                            src={representativeVideo.url}
                            muted
                            playsInline
                            loop
                            preload="metadata"
                          />
                        ) : (
                          <div className="list-video-empty">영상 없음</div>
                        )}
                        {isCenter ? <span className="auto-play-badge">자동 재생 중</span> : null}
                      </div>

                      <div className="content">
                        <h2>{post.title}</h2>

                        <p>
                          {post.description?.length > 60
                            ? post.description.slice(0, 60) + "..."
                            : post.description}
                        </p>

                        <p style={{ fontSize: "14px", color: "#777" }}>
                          작성자: {post.nickname || "익명"} · 좋아요 {getPostLikeCount(post)}개
                        </p>

                        <div className="vote-preview">
                          {total === 0 ? (
                            <span>아직 투표 없음</span>
                          ) : (
                            topVotes.map(([option, count]) => {
                              const percent = Math.round((count / total) * 100);

                              return (
                                <span key={option}>
                                  {option} {percent}%
                                </span>
                              );
                            })
                          )}
                        </div>

                        <p style={{ fontSize: "14px", color: "#777" }}>
                          총 {total}명 참여
                        </p>
                      </div>
                    </div>
                  </Link>
                );
              })
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default ListPage;
