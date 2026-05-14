import Sidebar from "../components/Sidebar";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import "./ProfilePage.css";

function getAvatarText(nickname) {
  const clean = (nickname || "익명").trim();
  return clean.slice(0, 1).toUpperCase();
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
    ? [{ id: `${post.id}-0`, name: "대표 영상", url: post.videoUrl }]
    : [];
}

function ProfilePostCard({ post, saved = false }) {
  const videos = getPostVideos(post);
  const representativeVideo = videos[0];

  return (
    <Link to={`/post/${post.id}`} className="profile-post-card">
      <div className="profile-post-thumb">
        {representativeVideo ? (
          <video src={representativeVideo.url} muted playsInline preload="metadata" />
        ) : (
          <span>영상 없음</span>
        )}
      </div>
      <div className="profile-post-info">
        <strong>{post.title}</strong>
        <p>
          {post.description?.length > 60
            ? post.description.slice(0, 60) + "..."
            : post.description || "내용 없음"}
        </p>
        <small>{saved ? "저장한 영상" : "내가 올린 영상"} · 작성자 {post.nickname || "익명"}</small>
      </div>
    </Link>
  );
}

function ProfileMetaItem({ label, value }) {
  return (
    <div className="profile-meta-item">
      <span>{label}</span>
      <strong>{value || "미입력"}</strong>
    </div>
  );
}

function getSavedUsers() {
  return JSON.parse(localStorage.getItem("users") || "[]");
}

function ProfilePage() {
  const { userId: profileUserId } = useParams();
  const savedUser = JSON.parse(localStorage.getItem("user"));
  const users = getSavedUsers();
  const savedPosts = JSON.parse(localStorage.getItem("posts")) || [];

  const fallbackUserFromPosts = profileUserId
    ? (() => {
        const post = savedPosts.find((item) => String(item.userId) === String(profileUserId));
        if (post) return { id: post.userId, nickname: post.nickname };

        for (const item of savedPosts) {
          for (const comment of item.comments || []) {
            if (String(comment.userId) === String(profileUserId)) return { id: comment.userId, nickname: comment.nickname };
            for (const reply of comment.replies || []) {
              if (String(reply.userId) === String(profileUserId)) return { id: reply.userId, nickname: reply.nickname };
            }
          }
        }

        return null;
      })()
    : null;

  const viewedUser = profileUserId
    ? users.find((item) => String(item.id) === String(profileUserId)) || fallbackUserFromPosts
    : savedUser;

  const isOwnProfile = !!savedUser && !!viewedUser && String(savedUser.id) === String(viewedUser.id);

  const [nickname, setNickname] = useState(viewedUser?.nickname || "");
  const [drivingExperience, setDrivingExperience] = useState(viewedUser?.drivingExperience || "");
  const [vehicleType, setVehicleType] = useState(viewedUser?.vehicleType || "");
  const [accidentFreeYears, setAccidentFreeYears] = useState(viewedUser?.accidentFreeYears || "");
  const [usualDrivingArea, setUsualDrivingArea] = useState(viewedUser?.usualDrivingArea || "");
  const [bio, setBio] = useState(viewedUser?.bio || "");
  const [activeTab, setActiveTab] = useState("mine");

  if (!viewedUser) {
    return (
      <div className="layout">
        <Sidebar />
        <div className="page">
          <div className="card">
            <h1>프로필</h1>
            <p>{profileUserId ? "사용자를 찾을 수 없습니다." : "로그인이 필요합니다."}</p>
          </div>
        </div>
      </div>
    );
  }

  const myPosts = savedPosts.filter((post) => String(post.userId) === String(viewedUser.id));
  const savedPostIds = isOwnProfile
    ? JSON.parse(localStorage.getItem(`savedPostIds_${viewedUser.id}`) || "[]")
    : [];
  const savedVideoPosts = savedPostIds
    .map((postId) => savedPosts.find((post) => String(post.id) === String(postId)))
    .filter(Boolean);

  const handleSaveProfile = () => {
    if (!isOwnProfile) return;

    if (!nickname.trim()) {
      alert("닉네임을 입력해줘");
      return;
    }

    const newNickname = nickname.trim();
    const updatedUser = {
      ...viewedUser,
      nickname: newNickname,
      drivingExperience,
      vehicleType,
      accidentFreeYears,
      usualDrivingArea: usualDrivingArea.trim(),
      bio: bio.trim(),
    };

    localStorage.setItem("user", JSON.stringify(updatedUser));
    localStorage.setItem("nickname", newNickname);

    const updatedUsers = users.map((user) =>
      user.id === savedUser.id
        ? {
            ...user,
            nickname: newNickname,
            drivingExperience,
            vehicleType,
            accidentFreeYears,
            usualDrivingArea: usualDrivingArea.trim(),
            bio: bio.trim(),
          }
        : user
    );
    localStorage.setItem("users", JSON.stringify(updatedUsers));

    const updatedPosts = savedPosts.map((post) => ({
      ...post,
      nickname: post.userId === savedUser.id ? newNickname : post.nickname,
      comments: (post.comments || []).map((comment) => ({
        ...comment,
        nickname: comment.userId === savedUser.id ? newNickname : comment.nickname,
        replies: (comment.replies || []).map((reply) => ({
          ...reply,
          nickname: reply.userId === savedUser.id ? newNickname : reply.nickname,
        })),
      })),
    }));

    localStorage.setItem("posts", JSON.stringify(updatedPosts));
    alert("프로필 저장됨!");
  };

  return (
    <div className="layout">
      <Sidebar />

      <div className="profile-page page">
        <div className="profile-card card">
          <div className="profile-header">
            <div className="profile-avatar">
              {getAvatarText(nickname)}
            </div>

            <div className="profile-title-area">
              <p className="profile-kicker">{isOwnProfile ? "내 운전 프로필" : "운전 프로필"}</p>
              <h1>{nickname || "익명"}</h1>
              <p>{bio || "아직 자기소개가 없습니다."}</p>
            </div>
          </div>

          <div className="profile-meta-grid">
            <ProfileMetaItem label="운전경력" value={drivingExperience} />
            <ProfileMetaItem label="차량 종류" value={vehicleType} />
            <ProfileMetaItem label="무사고 경력" value={accidentFreeYears} />
            <ProfileMetaItem label="주 운전 지역" value={usualDrivingArea} />
          </div>

          {isOwnProfile && (
          <section className="profile-edit-panel">
            <h2>프로필 수정</h2>
            <div className="profile-edit-grid">
              <label>
                닉네임
                <input
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  placeholder="닉네임 입력"
                />
              </label>

              <label>
                운전경력
                <select value={drivingExperience} onChange={(e) => setDrivingExperience(e.target.value)}>
                  <option value="">선택 안 함</option>
                  <option value="1년 미만">1년 미만</option>
                  <option value="1~3년">1~3년</option>
                  <option value="3~5년">3~5년</option>
                  <option value="5~10년">5~10년</option>
                  <option value="10년 이상">10년 이상</option>
                </select>
              </label>

              <label>
                차량 종류
                <select value={vehicleType} onChange={(e) => setVehicleType(e.target.value)}>
                  <option value="">선택 안 함</option>
                  <option value="경차">경차</option>
                  <option value="승용차">승용차</option>
                  <option value="SUV">SUV</option>
                  <option value="승합차">승합차</option>
                  <option value="트럭">트럭</option>
                  <option value="버스">버스</option>
                  <option value="오토바이">오토바이</option>
                  <option value="기타">기타</option>
                </select>
              </label>

              <label>
                무사고 경력
                <select value={accidentFreeYears} onChange={(e) => setAccidentFreeYears(e.target.value)}>
                  <option value="">선택 안 함</option>
                  <option value="없음">없음</option>
                  <option value="1년 이상">1년 이상</option>
                  <option value="3년 이상">3년 이상</option>
                  <option value="5년 이상">5년 이상</option>
                  <option value="10년 이상">10년 이상</option>
                </select>
              </label>

              <label>
                주 운전 지역
                <input
                  value={usualDrivingArea}
                  onChange={(e) => setUsualDrivingArea(e.target.value)}
                  placeholder="예: 서울, 경기, 고속도로 위주"
                />
              </label>
            </div>

            <label className="profile-bio-edit">
              자기소개
              <textarea
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="자기소개는 비워도 괜찮아요."
                rows={3}
              />
            </label>

            <button onClick={handleSaveProfile}>프로필 저장</button>
            </section>

          )}

          {isOwnProfile && (
            <div className="profile-tabs">
              <button
                onClick={() => setActiveTab("mine")}
                className={activeTab === "mine" ? "active" : ""}
              >
                내가 올린 게시글 {myPosts.length}
              </button>
              <button
                onClick={() => setActiveTab("saved")}
                className={activeTab === "saved" ? "active" : ""}
              >
                저장한 영상 {savedVideoPosts.length}
              </button>
            </div>
          )}

          {activeTab === "mine" || !isOwnProfile ? (
            <section className="profile-section">
              <h3>{isOwnProfile ? "내가 올린 게시글" : `${viewedUser.nickname || "익명"}님의 게시글`}</h3>
              {myPosts.length === 0 ? (
                <p className="profile-empty">아직 올린 게시글이 없습니다.</p>
              ) : (
                myPosts.map((post) => <ProfilePostCard key={post.id} post={post} />)
              )}
            </section>
          ) : (
            <section className="profile-section">
              <h3>저장한 영상</h3>
              {savedVideoPosts.length === 0 ? (
                <p className="profile-empty">아직 저장한 영상이 없습니다.</p>
              ) : (
                savedVideoPosts.map((post) => (
                  <ProfilePostCard key={post.id} post={post} saved />
                ))
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

export default ProfilePage;
