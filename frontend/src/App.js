import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Provider } from "./components/ui/provider";
import { Home } from "./pages/Home.js";
import { Signup } from "./pages/Signup.js";
import { Login } from "./pages/Login.js";
import { GroupDetail } from "./pages/GroupDetail.js";

function App() {
  return (
    <Provider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/groups/:group_id" element={<GroupDetail />} />
        </Routes>
      </BrowserRouter>
    </Provider>
  );
}

export default App;
