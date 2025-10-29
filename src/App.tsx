import { Route, BrowserRouter, Routes } from "react-router-dom";
import JobList from "./components/JobList";
import InterviewDashboard from "./components/InterviewDashboard";


export default function App() {
  return (
    <BrowserRouter> 
      <div className="App">
        <Routes>
          <Route path="/" element={<JobList />} />
          <Route path="/interview" element={<InterviewDashboard />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}


