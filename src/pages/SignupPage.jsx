import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./LoginPage.css";

function getSavedUsers() {
  return JSON.parse(localStorage.getItem("users") || "[]");
}

function SignupPage() {
  const [loginId, setLoginId] = useState("");
  const [nickname, setNickname] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [drivingExperience, setDrivingExperience] = useState("");
  const [vehicleType, setVehicleType] = useState("");
  const [accidentFreeYears, setAccidentFreeYears] = useState("");
  const [usualDrivingArea, setUsualDrivingArea] = useState("");
  const [bio, setBio] = useState("");
  const navigate = useNavigate();

  const handleSignup = (e) => {
    e.preventDefault();

    const cleanId = loginId.trim();
    const cleanNickname = nickname.trim();

    if (!cleanId || !cleanNickname || !password || !passwordConfirm) {
      alert("아이디, 닉네임, 비밀번호, 비밀번호 확인을 입력해주세요.");
      return;
    }

    if (cleanId.length < 3) {
      alert("아이디는 3글자 이상으로 만들어주세요.");
      return;
    }

    if (cleanNickname.length < 2) {
      alert("닉네임은 2글자 이상으로 만들어주세요.");
      return;
    }

    if (password.length < 4) {
      alert("비밀번호는 4글자 이상으로 만들어주세요.");
      return;
    }

    if (password !== passwordConfirm) {
      alert("비밀번호가 서로 다릅니다.");
      return;
    }

    const users = getSavedUsers();
    const alreadyExists = users.some((item) => item.loginId === cleanId);

    if (alreadyExists) {
      alert("이미 사용 중인 아이디입니다.");
      return;
    }

    const nicknameExists = users.some((item) => item.nickname === cleanNickname);
    if (nicknameExists) {
      alert("이미 사용 중인 닉네임입니다.");
      return;
    }

    const newUser = {
      id: `user-${Date.now()}`,
      loginId: cleanId,
      password,
      nickname: cleanNickname,
      drivingExperience,
      vehicleType,
      accidentFreeYears,
      usualDrivingArea: usualDrivingArea.trim(),
      bio: bio.trim(),
      createdAt: new Date().toISOString(),
    };

    const publicUser = {
      id: newUser.id,
      loginId: newUser.loginId,
      nickname: newUser.nickname,
      drivingExperience: newUser.drivingExperience,
      vehicleType: newUser.vehicleType,
      accidentFreeYears: newUser.accidentFreeYears,
      usualDrivingArea: newUser.usualDrivingArea,
      bio: newUser.bio,
    };

    localStorage.setItem("users", JSON.stringify([...users, newUser]));
    localStorage.setItem("user", JSON.stringify(publicUser));
    localStorage.setItem("nickname", newUser.nickname);

    alert("가입이 완료되었습니다.");
    navigate("/");
  };

  return (
    <main className="auth-page signup-page">
      <section className="auth-visual-panel">
        <div className="auth-hero-card">
          <span className="auth-hero-badge">JOIN PANGYEOLSO</span>
          <h2>내 운전 프로필을 만들고<br />사고 의견을 남겨보세요</h2>
          <p>운전경력과 차량 정보를 입력하면 댓글과 프로필에서 더 신뢰감 있게 보여요.</p>
        </div>
      </section>

      <section className="auth-form-panel">
        <div className="auth-box signup-box">
          <p className="auth-kicker">일반 고객 회원가입</p>
          <h1>가입하기</h1>
          <h2>기본 정보만 입력하면 바로 시작할 수 있어요</h2>

          <form onSubmit={handleSignup} className="auth-form">
            <div className="auth-form-grid">
              <label>
                아이디
                <input
                  value={loginId}
                  onChange={(e) => setLoginId(e.target.value)}
                  placeholder="로그인 아이디"
                  autoComplete="username"
                />
              </label>

              <label>
                닉네임
                <input
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  placeholder="게시글에 보일 이름"
                  autoComplete="nickname"
                />
              </label>
            </div>

            <div className="auth-form-grid">
              <label>
                비밀번호
                <input
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  type="password"
                  placeholder="비밀번호"
                  autoComplete="new-password"
                />
              </label>

              <label>
                비밀번호 확인
                <input
                  value={passwordConfirm}
                  onChange={(e) => setPasswordConfirm(e.target.value)}
                  type="password"
                  placeholder="비밀번호 확인"
                  autoComplete="new-password"
                />
              </label>
            </div>

            <div className="auth-profile-section">
              <strong>프로필 자기소개</strong>
              <p>아래 내용은 비워도 가입할 수 있어요.</p>

              <div className="auth-form-grid">
                <label>
                  운전경력
                  <select
                    value={drivingExperience}
                    onChange={(e) => setDrivingExperience(e.target.value)}
                  >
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
              </div>

              <div className="auth-form-grid">
                <label>
                  무사고 경력
                  <select
                    value={accidentFreeYears}
                    onChange={(e) => setAccidentFreeYears(e.target.value)}
                  >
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

              <label>
                한 줄 소개
                <textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="예: 출퇴근 운전 위주로 사고 사례를 많이 봅니다."
                  rows={3}
                />
              </label>
            </div>

            <button type="submit" className="auth-primary-button">
              일반 회원가입
            </button>
          </form>

          <div className="auth-link-area">
            <span>이미 계정이 있으신가요?</span>
            <Link to="/login">로그인하기</Link>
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

export default SignupPage;
