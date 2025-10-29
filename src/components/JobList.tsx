import React from 'react';
import { useNavigate } from 'react-router-dom';
const JobList: React.FC = () => {
  const navigate = useNavigate();

  // Sample job data - in a real app, this would come from an API
  const jobs = [
    {
      id: '1',
      job_name: 'React Native Developer',
      job_description: 'We are looking for a skilled React Native developer to build and maintain cross-platform mobile apps. The candidate should have experience with Redux, REST APIs, and performance optimization.',
      about_company: 'TechLance is a healthcare-focused software startup providing mobile-first solutions for hospitals and medical professionals.',
    },
    {
      id: '2',
      job_name: 'Frontend Developer',
      job_description: 'Join our team as a Frontend Developer to create stunning user interfaces using React, TypeScript, and modern CSS frameworks. Experience with state management and API integration required.',
      about_company: 'InnovateCorp is a fintech company revolutionizing digital banking with cutting-edge technology and user-centric design.',
    },
    {
      id: '3',
      job_name: 'Full Stack Developer',
      job_description: 'We need a Full Stack Developer proficient in Node.js, React, and PostgreSQL. Experience with cloud deployment and microservices architecture is a plus.',
      about_company: 'CloudTech Solutions provides enterprise software solutions for Fortune 500 companies, focusing on scalability and performance.',
    },
    {
      id: '4',
      job_name: 'UI/UX Designer',
      job_description: 'Looking for a creative UI/UX Designer with experience in Figma, Adobe Creative Suite, and user research. Must have a strong portfolio showcasing mobile and web design.',
      about_company: 'DesignStudio is a creative agency specializing in digital product design for startups and established brands.',
    },
    {
      id: '5',
      job_name: 'DevOps Engineer',
      job_description: 'Seeking a DevOps Engineer with expertise in AWS, Docker, Kubernetes, and CI/CD pipelines. Experience with monitoring and infrastructure automation required.',
      about_company: 'ScaleUp Technologies helps companies build and maintain robust, scalable infrastructure for high-growth applications.',
    },
    {
      id: '6',
      job_name: 'Data Scientist',
      job_description: 'Join our data team to build machine learning models and analyze large datasets. Proficiency in Python, R, and SQL required. Experience with TensorFlow or PyTorch preferred.',
      about_company: 'DataInsights is a leading analytics company providing AI-powered solutions for e-commerce and retail businesses.',
    }
  ];

  const handleStartInterview = (job: any) => {
    console.log('Starting interview for job:', job);
    const params = new URLSearchParams({
      job_name: job.job_name,
      job_description: job.job_description,
      about_company: job.about_company,
    });
    
    console.log('URL params:', params.toString());
    navigate(`/interview?${params.toString()}`);
  };

  return (
    <div className="container">
      <div style={{ textAlign: 'center', marginBottom: '40px' }}>
        <h1 style={{ 
          fontSize: '3rem', 
          fontWeight: '700', 
          color: 'white', 
          marginBottom: '16px',
          textShadow: '0 2px 4px rgba(0,0,0,0.3)'
        }}>
          AI Recruiter System
        </h1>
        <p style={{ 
          fontSize: '1.2rem', 
          color: 'rgba(255,255,255,0.9)', 
          maxWidth: '600px', 
          margin: '0 auto',
          lineHeight: '1.6'
        }}>
          Experience the future of recruitment with AI-powered voice interviews. 
          Select a position below to start your interview journey.
        </p>
      </div>

      <div className="job-list">
        {jobs.map((job) => (
          <div key={job.id} className="job-card">
            <h2 className="job-title">{job.job_name}</h2>
            <p className="job-description">{job.job_description}</p>
            <p className="company-info">
              <strong>About the company:</strong> {job.about_company}
            </p>
            <button
              className="start-interview-btn"
              onClick={() => handleStartInterview(job)}
            >
              Start Interview
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default JobList;
