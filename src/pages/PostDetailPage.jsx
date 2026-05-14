import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import AccidentMapViewer from "../components/accidentMap/AccidentMapViewer";
import "./PostDetailPage.css";

const voteOptions = [
  "100:0", "90:10", "80:20", "70:30", "60:40",
  "50:50", "40:60", "30:70", "20:80", "10:90", "0:100",
];

function getRandomNickname() {
  const animals = ["호랑이", "고양이", "강아지", "여우", "늑대"];
  const adjectives = ["빠른", "귀여운", "화난", "졸린", "용감한"];
  const animal = animals[Math.floor(Math.random() * animals.length)];
  const adj = adjectives[Math.floor(Math.random() * adjectives.length)];
  return `${adj} ${animal}`;
}

function getUserNickname() {
  let nickname = localStorage.getItem("nickname");
  if (!nickname) {
    nickname = getRandomNickname();
    localStorage.setItem("nickname", nickname);
  }
  return nickname;
}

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
    ? [{ id: `${post.id}-0`, name: "영상 1", url: post.videoUrl }]
    : [];
}

function hasLiked(likes, userId) {
  return Array.isArray(likes) && likes.includes(userId);
}

function toggleLikeList(likes, userId) {
  const currentLikes = Array.isArray(likes) ? likes : [];
  return currentLikes.includes(userId)
    ? currentLikes.filter((targetId) => targetId !== userId)
    : [...currentLikes, userId];
}

function getSavedPostIds(userId) {
  if (!userId) return [];
  return JSON.parse(localStorage.getItem(`savedPostIds_${userId}`) || "[]");
}

function setSavedPostIds(userId, postIds) {
  localStorage.setItem(`savedPostIds_${userId}`, JSON.stringify(postIds));
}

function getAvatarText(nickname) {
  const clean = (nickname || "익명").trim();
  return clean.slice(0, 1).toUpperCase();
}

function UserAvatar({ nickname, size = 40 }) {
  return (
    <div
      className="user-avatar"
      style={{ width: size, height: size, fontSize: Math.max(13, size * 0.42) }}
      aria-label="프로필사진"
    >
      {getAvatarText(nickname)}
    </div>
  );
}

function PostDetailPage() {
  const user = JSON.parse(localStorage.getItem("user"));
  const { id } = useParams();
  const navigate = useNavigate();
  const commentsRef = useRef(null);
  const videoRefs = useRef([]);

  const [post, setPost] = useState(null);
  const [activeVideoIndex, setActiveVideoIndex] = useState(0);
  const [isPopupOpen, setIsPopupOpen] = useState(false);
  const [selectedOption, setSelectedOption] = useState("");
  const [commentText, setCommentText] = useState("");
  const [replyTarget, setReplyTarget] = useState(null);
  const [expandedReplies, setExpandedReplies] = useState({});
  const [showComments, setShowComments] = useState(false);
  const [isSaved, setIsSaved] = useState(false);

  useEffect(() => {
    const savedPosts = JSON.parse(localStorage.getItem("posts")) || [];
    const foundPost = savedPosts.find((item) => String(item.id) === id);
    setPost(foundPost);
    setActiveVideoIndex(0);
  }, [id]);

  useEffect(() => {
    if (!user) {
      setIsSaved(false);
      return;
    }
    setIsSaved(getSavedPostIds(user.id).some((postId) => String(postId) === String(id)));
  }, [id, user?.id]);


  const openUserProfile = (targetUserId) => {
    if (!targetUserId) return;
    navigate(`/profile/${targetUserId}`);
  };

  const openActiveVideoFullscreen = () => {
    const video = videoRefs.current[activeVideoIndex];
    if (!video) return;

    const target = video.requestFullscreen ? video : video.parentElement;
    if (target?.requestFullscreen) {
      target.requestFullscreen().catch(() => {
        alert("전체화면을 실행할 수 없어요. 브라우저 권한이나 미리보기 환경을 확인해주세요.");
      });
    } else if (video.webkitEnterFullscreen) {
      video.webkitEnterFullscreen();
    } else {
      alert("이 브라우저에서는 전체화면을 지원하지 않아요.");
    }
  };

  const getUserIdForAction = () => {
    if (!user) {
      alert("로그인 후 이용해주세요.");
      return null;
    }
    return user.id;
  };

  const getVotes = (targetPost) => {
    return (
      targetPost.votes ||
      voteOptions.reduce((acc, option) => {
        acc[option] = 0;
        return acc;
      }, {})
    );
  };

  const updatePost = (updateFn) => {
    const savedPosts = JSON.parse(localStorage.getItem("posts")) || [];
    const updatedPosts = savedPosts.map((item) =>
      String(item.id) === id ? updateFn(item) : item
    );

    localStorage.setItem("posts", JSON.stringify(updatedPosts));
    setPost(updatedPosts.find((item) => String(item.id) === id));
  };

  const handleTogglePostLike = () => {
    const userId = getUserIdForAction();
    if (!userId) return;

    updatePost((item) => ({
      ...item,
      likes: toggleLikeList(item.likes, userId),
    }));
  };

  const handleToggleSave = () => {
    const userId = getUserIdForAction();
    if (!userId) return;

    const currentIds = getSavedPostIds(userId);
    const alreadySaved = currentIds.some((postId) => String(postId) === String(id));
    const nextIds = alreadySaved
      ? currentIds.filter((postId) => String(postId) !== String(id))
      : [id, ...currentIds];

    setSavedPostIds(userId, nextIds);
    setIsSaved(!alreadySaved);
  };

  const handleSharePlaceholder = () => {
    alert("공유 기능은 자리만 만들어뒀어요. 나중에 링크 복사/카카오 공유를 붙이면 됩니다.");
  };

  const handleToggleCommentLike = (commentId) => {
    const userId = getUserIdForAction();
    if (!userId) return;

    updatePost((item) => ({
      ...item,
      comments: (item.comments || []).map((comment) =>
        comment.id === commentId
          ? { ...comment, likes: toggleLikeList(comment.likes, userId) }
          : comment
      ),
    }));
  };

  const handleToggleReplyLike = (commentId, replyId) => {
    const userId = getUserIdForAction();
    if (!userId) return;

    updatePost((item) => ({
      ...item,
      comments: (item.comments || []).map((comment) => {
        if (comment.id !== commentId) return comment;
        return {
          ...comment,
          replies: (comment.replies || []).map((reply) =>
            reply.id === replyId
              ? { ...reply, likes: toggleLikeList(reply.likes, userId) }
              : reply
          ),
        };
      }),
    }));
  };

  const handleVote = (option) => {
    const userId = getUserIdForAction();
    if (!userId) return;

    updatePost((item) => {
      const currentVotes = getVotes(item);
      return {
        ...item,
        votes: {
          ...currentVotes,
          [option]: (currentVotes[option] || 0) + 1,
        },
      };
    });

    setIsPopupOpen(false);
    setSelectedOption("");
  };

  const handleDeletePost = () => {
    const userId = getUserIdForAction();
    if (!userId) return;

    if (post.userId !== user.id) {
      alert("내가 올린 게시글만 삭제할 수 있습니다.");
      return;
    }

    const isConfirm = window.confirm("게시글을 삭제하시겠습니까?");
    if (!isConfirm) return;

    const savedPosts = JSON.parse(localStorage.getItem("posts")) || [];
    const updatedPosts = savedPosts.filter(
      (item) => String(item.id) !== String(post.id)
    );

    localStorage.setItem("posts", JSON.stringify(updatedPosts));
    alert("게시글이 삭제되었습니다.");
    navigate("/");
  };

  const handleDeleteComment = (commentId) => {
    const userId = getUserIdForAction();
    if (!userId) return;

    updatePost((item) => ({
      ...item,
      comments: (item.comments || []).map((comment) => {
        if (comment.id !== commentId) return comment;
        if (comment.userId !== user.id) {
          alert("내가 쓴 댓글만 삭제할 수 있습니다.");
          return comment;
        }

        const isConfirm = window.confirm("삭제하시겠습니까?");
        if (!isConfirm) return comment;

        return {
          ...comment,
          isDeleted: true,
          deletedText: comment.text,
          deletedNickname: comment.nickname,
          deletedAt: new Date().toISOString(),
          text: "삭제된 댓글입니다.",
        };
      }),
    }));
  };

  const handleDeleteReply = (commentId, replyId) => {
    const userId = getUserIdForAction();
    if (!userId) return;

    const isConfirm = window.confirm("삭제하시겠습니까?");
    if (!isConfirm) return;

    updatePost((item) => ({
      ...item,
      comments: (item.comments || []).map((comment) => {
        if (comment.id !== commentId) return comment;

        return {
          ...comment,
          replies: (comment.replies || []).map((reply) => {
            if (reply.id !== replyId) return reply;

            if (reply.userId !== user.id) {
              alert("내가 쓴 답글만 삭제할 수 있습니다.");
              return reply;
            }

            return {
              ...reply,
              isDeleted: true,
              deletedText: reply.text,
              deletedNickname: reply.nickname,
              deletedAt: new Date().toISOString(),
              text: "삭제된 답글입니다.",
            };
          }),
        };
      }),
    }));
  };

  const handleSubmitComment = () => {
    const userId = getUserIdForAction();
    if (!userId) return;

    if (!commentText.trim()) {
      alert("내용을 입력해주세요");
      return;
    }

    updatePost((item) => {
      const currentComments = item.comments || [];
      const nickname = user.nickname || getUserNickname();

      if (replyTarget) {
        return {
          ...item,
          comments: currentComments.map((comment) => {
            if (comment.id !== replyTarget.id) return comment;

            return {
              ...comment,
              replies: [
                ...(comment.replies || []),
                {
                  id: Date.now(),
                  text: commentText,
                  nickname,
                  userId: user.id,
                  likes: [],
                },
              ],
            };
          }),
        };
      }

      return {
        ...item,
        comments: [
          ...currentComments,
          {
            id: Date.now(),
            text: commentText,
            nickname,
            userId: user.id,
            replies: [],
            likes: [],
          },
        ],
      };
    });

    setShowComments(true);
    setCommentText("");

    if (replyTarget) {
      setExpandedReplies({
        ...expandedReplies,
        [replyTarget.id]: true,
      });
      setReplyTarget(null);
    }
  };

  if (!post) {
    return (
      <div className="page">
        <p>게시글 없음</p>
        <Link to="/">목록으로</Link>
      </div>
    );
  }

  const postVideos = getPostVideos(post);
  const votes = getVotes(post);
  const total = Object.values(votes).reduce((sum, count) => sum + count, 0);
  const comments = post.comments || [];
  const postLikeCount = Array.isArray(post.likes) ? post.likes.length : 0;
  const postLiked = user ? hasLiked(post.likes, user.id) : false;
  const commentCount = comments.reduce((sum, comment) => sum + 1 + (comment.replies || []).length, 0);

  const goPrevVideo = () => {
    setActiveVideoIndex((prev) =>
      prev === 0 ? postVideos.length - 1 : prev - 1
    );
  };

  const goNextVideo = () => {
    setActiveVideoIndex((prev) =>
      prev === postVideos.length - 1 ? 0 : prev + 1
    );
  };

  const openComments = () => {
    setShowComments((prev) => !prev);
    setTimeout(() => commentsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  };

  return (
    <div className="post-detail-page">
      <Link to="/" className="back-link">← 목록으로</Link>

      <div className="post-detail-layout">
        <div className="post-main-card">
          <button
            type="button"
            className="post-author-bar author-profile-button"
            onClick={() => openUserProfile(post.userId)}
          >
            <UserAvatar nickname={post.nickname} />
            <div>
              <strong>{post.nickname || "익명"}</strong>
              <p>사고 영상 게시글</p>
            </div>
          </button>

          <div className="detail-video-frame">
            {postVideos.length > 0 ? (
              <div
                className="detail-video-slider"
                style={{
                  width: `${postVideos.length * 100}%`,
                  transform: `translateX(-${activeVideoIndex * (100 / postVideos.length)}%)`,
                }}
              >
                {postVideos.map((video, index) => (
                  <div
                    className="detail-video-slide"
                    key={video.id || `${video.url}-${index}`}
                    style={{ width: `${100 / postVideos.length}%` }}
                  >
                    <video
                      ref={(node) => {
                        if (node) videoRefs.current[index] = node;
                      }}
                      src={video.url}
                      controls={activeVideoIndex === index}
                      playsInline
                    />
                  </div>
                ))}
              </div>
            ) : (
              <div className="detail-video-empty">영상 없음</div>
            )}

            {postVideos.length > 1 && (
              <>
                <button onClick={goPrevVideo} className="video-arrow left" aria-label="이전 영상">‹</button>
                <button onClick={goNextVideo} className="video-arrow right" aria-label="다음 영상">›</button>
                <div className="video-count-badge">{activeVideoIndex + 1} / {postVideos.length}</div>
              </>
            )}

            {postVideos.length > 0 && (
              <button
                type="button"
                onClick={openActiveVideoFullscreen}
                className="custom-fullscreen-button"
                aria-label="전체화면"
              >
                ⛶ 전체화면
              </button>
            )}
          </div>

          {postVideos.length > 1 && (
            <div className="video-chip-row">
              {postVideos.map((video, index) => (
                <button
                  key={video.id || `${video.url}-${index}`}
                  onClick={() => setActiveVideoIndex(index)}
                  className={activeVideoIndex === index ? "active" : ""}
                >
                  영상 {index + 1}
                </button>
              ))}
            </div>
          )}

          <div className="post-action-bar">
            <button onClick={() => setIsPopupOpen(true)} className="post-action-button">
              <span className="action-circle">✓</span>
              <strong>{total}</strong>
              <small>투표인원</small>
            </button>
            <button onClick={handleTogglePostLike} className="post-action-button">
              <span className={`action-circle ${postLiked ? "liked" : ""}`}>{postLiked ? "♥" : "♡"}</span>
              <strong>{postLikeCount}</strong>
              <small>좋아요</small>
            </button>
            <button onClick={openComments} className="post-action-button">
              <span className="action-circle">💬</span>
              <strong>{commentCount}</strong>
              <small>댓글</small>
            </button>
            <button onClick={handleSharePlaceholder} className="post-action-button">
              <span className="action-circle">↗</span>
              <strong>공유</strong>
              <small>준비중</small>
            </button>
            <button onClick={handleToggleSave} className="post-action-button">
              <span className={`action-circle ${isSaved ? "saved" : ""}`}>{isSaved ? "★" : "☆"}</span>
              <strong>{isSaved ? "저장됨" : "저장"}</strong>
              <small>프로필</small>
            </button>
          </div>

          <div className="post-content-box">
            <h1>{post.title}</h1>
            <p>{post.description}</p>

            {user && post.userId === user.id && (
              <button onClick={handleDeletePost} className="delete-post-button">
                게시글 삭제
              </button>
            )}
          </div>

          <section ref={commentsRef} className={`comments-panel ${showComments ? "open" : ""}`}>
            <div className="comments-panel-header">
              <h3>댓글 {commentCount}</h3>
              <button onClick={() => setShowComments(false)}>닫기</button>
            </div>

            {comments.length === 0 ? (
              <p className="empty-comment">아직 댓글이 없음</p>
            ) : (
              comments.map((comment) => {
                const commentLiked = user ? hasLiked(comment.likes, user.id) : false;
                const commentLikeCount = Array.isArray(comment.likes) ? comment.likes.length : 0;

                return (
                  <div key={comment.id} className="comment-item">
                    <button
                      type="button"
                      className="comment-avatar-button"
                      onClick={() => !comment.isDeleted && openUserProfile(comment.userId)}
                      disabled={comment.isDeleted || !comment.userId}
                    >
                      <UserAvatar nickname={comment.isDeleted ? "알" : comment.nickname} size={34} />
                    </button>
                    <div className="comment-body">
                      <button
                        type="button"
                        className="comment-nickname-button"
                        onClick={() => !comment.isDeleted && openUserProfile(comment.userId)}
                        disabled={comment.isDeleted || !comment.userId}
                      >
                        {comment.isDeleted ? "알 수 없음" : comment.nickname || "익명"}
                      </button>
                      <p className={comment.isDeleted ? "deleted" : ""}>{comment.text}</p>

                      <div className="comment-actions">
                        {!comment.isDeleted && (
                          <button onClick={() => handleToggleCommentLike(comment.id)} className={commentLiked ? "liked" : ""}>
                            {commentLiked ? "♥" : "♡"} 좋아요 {commentLikeCount}
                          </button>
                        )}
                        {!comment.isDeleted && (
                          <button onClick={() => setReplyTarget(comment)}>답글 달기</button>
                        )}
                        {!comment.isDeleted && user && comment.userId === user.id && (
                          <button onClick={() => handleDeleteComment(comment.id)} className="danger">삭제</button>
                        )}
                      </div>

                      {(() => {
                        const replies = comment.replies || [];
                        const isExpanded = expandedReplies[comment.id];
                        const visibleReplies = isExpanded ? replies : replies.slice(0, 3);

                        return (
                          <>
                            {visibleReplies.map((reply) => {
                              const replyLiked = user ? hasLiked(reply.likes, user.id) : false;
                              const replyLikeCount = Array.isArray(reply.likes) ? reply.likes.length : 0;

                              return (
                                <div key={reply.id} className="reply-item">
                                  <span className="reply-mark">ㄴ</span>
                                  <button
                                    type="button"
                                    className="comment-avatar-button"
                                    onClick={() => !reply.isDeleted && openUserProfile(reply.userId)}
                                    disabled={reply.isDeleted || !reply.userId}
                                  >
                                    <UserAvatar nickname={reply.isDeleted ? "알" : reply.nickname} size={30} />
                                  </button>
                                  <div className="reply-body">
                                    <button
                                      type="button"
                                      className="comment-nickname-button"
                                      onClick={() => !reply.isDeleted && openUserProfile(reply.userId)}
                                      disabled={reply.isDeleted || !reply.userId}
                                    >
                                      {reply.isDeleted ? "알 수 없음" : reply.nickname || "익명"}
                                    </button>
                                    <p className={reply.isDeleted ? "deleted" : ""}>{reply.text}</p>

                                    <div className="comment-actions">
                                      {!reply.isDeleted && (
                                        <button onClick={() => handleToggleReplyLike(comment.id, reply.id)} className={replyLiked ? "liked" : ""}>
                                          {replyLiked ? "♥" : "♡"} 좋아요 {replyLikeCount}
                                        </button>
                                      )}
                                      {!reply.isDeleted && user && reply.userId === user.id && (
                                        <button onClick={() => handleDeleteReply(comment.id, reply.id)} className="danger">삭제</button>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              );
                            })}

                            {replies.length > 3 && (
                              <button
                                onClick={() =>
                                  setExpandedReplies({
                                    ...expandedReplies,
                                    [comment.id]: !expandedReplies[comment.id],
                                  })
                                }
                                className="more-replies-button"
                              >
                                {isExpanded ? "답글 가리기" : `답글 보기 (${replies.length - 3}개 더)`}
                              </button>
                            )}
                          </>
                        );
                      })()}
                    </div>
                  </div>
                );
              })
            )}
          </section>
        </div>

        <aside className="vote-side-card">
          <h3>투표 결과</h3>

          {voteOptions.map((option) => {
            const count = votes[option] || 0;
            const percent = total === 0 ? 0 : Math.round((count / total) * 100);

            return (
              <div key={option} className="vote-row">
                <div>
                  <span>{option}</span>
                  <span>{count}표 / {percent}%</span>
                </div>
                <div className="vote-bar-bg">
                  <div className="vote-bar-fill" style={{ width: `${percent}%` }} />
                </div>
              </div>
            );
          })}

          <p>총 {total}명 참여</p>
          <button
            onClick={() => {
              if (!user) {
                alert("로그인 후 이용해주세요.");
                return;
              }
              setIsPopupOpen(true);
            }}
            className="vote-button"
          >
            투표하기
          </button>

          {post.accidentMap ? (
            <div className="mini-map-box">
              <h4>사고상황 약도</h4>
              <AccidentMapViewer accidentMap={post.accidentMap} />
            </div>
          ) : null}
        </aside>
      </div>

      <div className="fixed-comment-input">
        {replyTarget && (
          <button onClick={() => setReplyTarget(null)} className="reply-cancel-button">
            답글 취소
          </button>
        )}
        <input
          value={commentText}
          onFocus={() => setShowComments(true)}
          onChange={(e) => setCommentText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              handleSubmitComment();
            }
          }}
          placeholder={replyTarget ? `${replyTarget.nickname || "익명"}에게 답글 입력 중...` : "댓글을 입력하세요"}
        />
        <button onClick={handleSubmitComment}>›</button>
      </div>

      {isPopupOpen && (
        <div className="vote-popup-bg">
          <div className="vote-popup-card">
            <h2>과실 비율 선택</h2>

            <div className="vote-option-grid">
              {voteOptions.map((option) => (
                <button
                  key={option}
                  onClick={() => setSelectedOption(option)}
                  className={selectedOption === option ? "active" : ""}
                >
                  {option}
                </button>
              ))}
            </div>

            <button
              onClick={() => {
                if (!selectedOption) {
                  alert("과실 비율을 선택해줘");
                  return;
                }
                handleVote(selectedOption);
              }}
              className="confirm-vote-button"
            >
              투표하기
            </button>

            <button
              onClick={() => {
                setIsPopupOpen(false);
                setSelectedOption("");
              }}
              className="close-vote-button"
            >
              닫기
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default PostDetailPage;
