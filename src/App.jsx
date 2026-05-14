import LoginPage from "./pages/LoginPage";
import SignupPage from "./pages/SignupPage";
import ProfilePage from "./pages/ProfilePage";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import ListPage from "./pages/ListPage";
import UploadPage from "./pages/UploadPage";
import PostDetailPage from "./pages/PostDetailPage";
import AccidentMapPage from "./pages/AccidentMapPage";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/" element={<ListPage />} />
        <Route path="/upload" element={<UploadPage />} />
        <Route path="/post/:id" element={<PostDetailPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/profile/:userId" element={<ProfilePage />} />
        <Route path="/accident-map" element={<AccidentMapPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;