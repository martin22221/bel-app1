import { Route, Routes } from 'react-router';
import Layout from './components/Layout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Login from './pages/Login.jsx';
import NotFound from './pages/NotFound.jsx';
import Register from './pages/Register.jsx';
import Result from './pages/Result.jsx';
import Stats from './pages/Stats.jsx';
import Test from './pages/Test.jsx';
import Topics from './pages/Topics.jsx';

function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/topics" element={<Topics />} />

        {/* Само за влезли потребители */}
        <Route element={<ProtectedRoute />}>
          <Route path="/test/:attemptId" element={<Test />} />
          <Route path="/result/:attemptId" element={<Result />} />
          <Route path="/stats" element={<Stats />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}

export default App;
