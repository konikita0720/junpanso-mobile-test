import Sidebar from "../components/Sidebar";
import "./UploadPage.css";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

const DRAFT_KEY = "uploadDraft";
const MAP_DRAFT_KEY = "accidentMapDraft";

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function UploadPage() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [videos, setVideos] = useState([]);
  const [accidentMap, setAccidentMap] = useState(null);
  const [isReadingVideo, setIsReadingVideo] = useState(false);
  const user = JSON.parse(localStorage.getItem("user"));

  useEffect(() => {
    const savedDraft = JSON.parse(
      sessionStorage.getItem(DRAFT_KEY) || localStorage.getItem(DRAFT_KEY) || "null"
    );
    const savedMap = JSON.parse(localStorage.getItem(MAP_DRAFT_KEY) || "null");

    if (savedDraft) {
      setTitle(savedDraft.title || "");
      setDescription(savedDraft.description || "");
      setVideos(savedDraft.videos || []);
    }

    if (savedMap) {
      setAccidentMap(savedMap);
    }
  }, []);

  const saveDraft = (nextVideos = videos) => {
    const draft = {
      title,
      description,
      videos: nextVideos,
    };

    sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    localStorage.setItem(
      DRAFT_KEY,
      JSON.stringify({ title, description, videos: [] })
    );
  };

  const openAccidentMapEditor = () => {
    saveDraft();
    navigate("/accident-map?mode=upload");
  };

  const handleVideoUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setIsReadingVideo(true);

    try {
      const newVideos = await Promise.all(
        files.map(async (file) => ({
          id: `${Date.now()}-${file.name}-${Math.random().toString(16).slice(2)}`,
          name: file.name,
          url: await fileToDataUrl(file),
        }))
      );

      setVideos((prev) => {
        const nextVideos = [...prev, ...newVideos];
        saveDraft(nextVideos);
        return nextVideos;
      });
    } catch (error) {
      console.error(error);
      alert("영상 파일을 읽는 중 문제가 생겼어요. 다른 파일로 다시 시도해주세요.");
    } finally {
      setIsReadingVideo(false);
      e.target.value = "";
    }
  };

  const removeVideo = (videoId) => {
    const nextVideos = videos.filter((video) => video.id !== videoId);
    setVideos(nextVideos);
    saveDraft(nextVideos);
  };

  const removeAccidentMap = () => {
    const isConfirm = window.confirm("추가한 사고상황 약도를 삭제할까요?");
    if (!isConfirm) return;

    localStorage.removeItem(MAP_DRAFT_KEY);
    setAccidentMap(null);
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!title.trim() || videos.length === 0) {
      alert("제목과 영상을 넣어줘");
      return;
    }

    if (!user) {
      alert("로그인 후 이용해주세요.");
      navigate("/login");
      return;
    }

    const postId = Date.now();
    const videoUrls = videos.map((video) => video.url);

    const newPost = {
      id: postId,
      userId: user.id,
      nickname: user.nickname,
      title: title.trim(),
      description,
      videoUrl: videoUrls[0],
      videoUrls,
      videos: videos.map((video, index) => ({
        id: `${postId}-${index}`,
        name: video.name,
        url: video.url,
      })),
      accidentMap,
      likes: [],
      comments: [],
      votes: {
        "100:0": 0,
        "90:10": 0,
        "80:20": 0,
        "70:30": 0,
        "60:40": 0,
        "50:50": 0,
        "40:60": 0,
        "30:70": 0,
        "20:80": 0,
        "10:90": 0,
        "0:100": 0,
      },
    };

    const savedPosts = JSON.parse(localStorage.getItem("posts")) || [];

    try {
      localStorage.setItem("posts", JSON.stringify([newPost, ...savedPosts]));
    } catch (error) {
      console.error(error);
      alert(
        "영상 용량이 커서 브라우저 저장공간에 저장하지 못했어요. 테스트용으로는 짧은 영상으로 다시 올려주세요. 실제 서비스에서는 서버 저장소로 해결해야 해요."
      );
      return;
    }

    sessionStorage.removeItem(DRAFT_KEY);
    localStorage.removeItem(DRAFT_KEY);
    localStorage.removeItem(MAP_DRAFT_KEY);

    alert("게시글 올림");
    navigate("/");
  };

  return (
    <div className="layout">
      <Sidebar />
      <div className="page">
        <h1 className="title">게시글 올리기</h1>

        <form className="form" onSubmit={handleSubmit}>
          <input
            className="input"
            type="text"
            placeholder="제목"
            maxLength={50}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />

          <p style={{ fontSize: "12px", color: "#777", textAlign: "right" }}>
            {title.length}/50
          </p>

          <textarea
            className="textarea"
            placeholder="내용"
            maxLength={1000}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />

          <p style={{ fontSize: "12px", color: "#777", textAlign: "right" }}>
            {description.length}/1000
          </p>

          <section className="video-upload-box">
            <div className="video-upload-header">
              <div>
                <strong>사고 영상</strong>
                <p>첫 번째 영상은 대표 영상으로 목록에 보여요.</p>
              </div>

              <button
                type="button"
                className="video-upload-button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isReadingVideo}
              >
                {videos.length === 0 ? "영상 올리기" : "+ 영상 더 올리기"}
              </button>
            </div>

            <input
              ref={fileInputRef}
              className="hidden-file-input"
              type="file"
              accept="video/*"
              multiple
              onChange={handleVideoUpload}
            />

            {isReadingVideo ? (
              <p className="video-upload-help">영상을 불러오는 중...</p>
            ) : null}

            {videos.length > 0 ? (
              <div className="video-preview-list">
                {videos.map((video, index) => (
                  <div className="video-preview-card" key={video.id}>
                    <div className="video-preview-frame">
                      <video src={video.url} controls />
                    </div>
                    <div className="video-preview-info">
                      <strong>{index === 0 ? "대표 영상" : `영상 ${index + 1}`}</strong>
                      <span>{video.name}</span>
                      <button type="button" onClick={() => removeVideo(video.id)}>
                        삭제
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-video-preview">아직 올린 영상이 없어요.</div>
            )}
          </section>

          <div className="accident-map-upload-box">
            <div>
              <strong>사고상황 약도</strong>
              <p>
                {accidentMap
                  ? `약도 추가됨 · 오브젝트 ${accidentMap.objects?.length || 0}개`
                  : "게시글에 사고 약도를 같이 넣을 수 있어요."}
              </p>
            </div>

            <div className="accident-map-upload-actions">
              <button type="button" onClick={openAccidentMapEditor}>
                {accidentMap ? "약도 수정하기" : "+ 사고상황 약도 추가하기"}
              </button>
              {accidentMap ? (
                <button type="button" className="danger" onClick={removeAccidentMap}>
                  삭제
                </button>
              ) : null}
            </div>
          </div>

          <button className="button" type="submit">
            게시글 올리기
          </button>
        </form>
      </div>
    </div>
  );
}

export default UploadPage;
