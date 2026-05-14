import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./LoginPage.css";

function getSavedUsers() {
  return JSON.parse(localStorage.getItem("users") || "[]");
}

function LoginPage() {
  const [loginId, setLoginId] = useState("");
  const [password, setPassword] = useState("");
  const navigate = useNavigate();

  const handleLogin = (e) => {
    e.preventDefault();

    if (!loginId.trim() || !password.trim()) {
      alert("아이디와 비밀번호를 입력해주세요.");
      return;
    }

    const users = getSavedUsers();
    const foundUser = users.find(
      (item) => item.loginId === loginId.trim() && item.password === password
    );

    if (!foundUser) {
      alert("아이디 또는 비밀번호가 맞지 않습니다.");
      return;
    }

    const user = {
      id: foundUser.id,
      loginId: foundUser.loginId,
      nickname: foundUser.nickname || foundUser.loginId,
      drivingExperience: foundUser.drivingExperience || "",
      vehicleType: foundUser.vehicleType || "",
      accidentFreeYears: foundUser.accidentFreeYears || "",
      usualDrivingArea: foundUser.usualDrivingArea || "",
      bio: foundUser.bio || "",
    };

    localStorage.setItem("user", JSON.stringify(user));
    localStorage.setItem("nickname", user.nickname);
    navigate("/");
  };

  return (
    <main className="auth-page">
      <section className="auth-visual-panel">
        <div className="auth-hero-card">
          <span className="auth-hero-badge">BLACKBOX VOTE</span>
          <h2>사고 영상을 보고<br />과실 의견을 나눠보세요</h2>
          <p>영상, 사고 약도, 투표, 댓글을 한 곳에서 확인하는 교통사고 판단 커뮤니티</p>
        </div>
      </section>

      <section className="auth-form-panel">
        <div className="auth-box">
          <p className="auth-kicker">전국민 교통사고 판결소</p>
          <h1>파결소</h1>
          <h2>사고 영상을 보고 판별해 보세요</h2>

          <form onSubmit={handleLogin} className="auth-form">
            <label>
              아이디
              <input
                value={loginId}
                onChange={(e) => setLoginId(e.target.value)}
                placeholder="아이디를 입력하세요"
                autoComplete="username"
              />
            </label>

            <label>
              비밀번호
              <input
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                type="password"
                placeholder="비밀번호를 입력하세요"
                autoComplete="current-password"
              />
            </label>

            <button type="submit" className="auth-primary-button">
              로그인
            </button>
          </form>

          <div className="auth-link-area">
            <span>처음 오셨나요?</span>
            <Link to="/signup">일반 회원가입</Link>
          </div>

          <div className="auth-lawyer-area">
            <span>변호사이신가요?</span>
            <button type="button" onClick={() => alert("변호사 가입은 아직 준비중입니다.")}>
              변호사 가입하기
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}

export default LoginPage;
