import React from 'react';
import './DummyPage.css';

const DummyPage = ({ title }) => {
  // Generate a placeholder image URL based on the title to make it look distinct
  let description = `This is the upcoming ${title} module. Here you will be able to manage all aspects related to ${title.toLowerCase()} in your facility.`;
  let imageSource = "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?q=80&w=1470&auto=format&fit=crop";

  if (title.toLowerCase().includes('equipment')) {
    imageSource = "https://images.unsplash.com/photo-1540497077202-7c8a3999166f?q=80&w=1470&auto=format&fit=crop";
    description = "Manage your gym equipment, track maintenance schedules, and monitor usage statistics.";
  } else if (title.toLowerCase().includes('report') || title.toLowerCase().includes('analytics') || title.toLowerCase().includes('forecast')) {
    imageSource = "https://images.unsplash.com/photo-1551288049-bebda4e38f71?q=80&w=1470&auto=format&fit=crop";
    description = "Dive deep into your data. View comprehensive reports, analytics, and forecasts to drive your business forward.";
  } else if (title.toLowerCase().includes('ai')) {
    imageSource = "https://images.unsplash.com/photo-1677442136019-21780ecad995?q=80&w=1632&auto=format&fit=crop";
    description = "Leverage the power of Artificial Intelligence to automate tasks, gain insights, and improve member experience.";
  } else if (title.toLowerCase().includes('finance') || title.toLowerCase().includes('billing') || title.toLowerCase().includes('expense') || title.toLowerCase().includes('payment')) {
    imageSource = "https://images.unsplash.com/photo-1554224155-6726b3ff858f?q=80&w=1511&auto=format&fit=crop";
    description = "Keep track of all financial transactions, invoices, expenses, and payments in one centralized location.";
  } else if (title.toLowerCase().includes('member') || title.toLowerCase().includes('staff') || title.toLowerCase().includes('crm') || title.toLowerCase().includes('lead')) {
    imageSource = "https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?q=80&w=1470&auto=format&fit=crop";
    description = "Manage your people effectively. From leads and members to your dedicated staff.";
  }

  return (
    <div className="dummy-page-container">
      <div className="dummy-page-content">
        <div className="dummy-header">
          <div>
            <h1 className="dummy-title">{title}</h1>
            <p className="dummy-subtitle">Module currently under development</p>
          </div>
          <span className="dummy-badge">
            Coming Soon
          </span>
        </div>

        <div className="dummy-card">
          <div className="dummy-image-container">
            <img 
              src={imageSource} 
              alt={`${title} Preview`}
              className="dummy-image"
            />
            <div className="dummy-image-overlay"></div>
            <div className="dummy-image-text">
              <h3 className="dummy-image-title">{title} Preview</h3>
              <p className="dummy-image-desc">
                {description}
              </p>
            </div>
          </div>
          
          <div className="dummy-body">
            <div className="dummy-grid">
              <div>
                <h4 className="dummy-section-title">What to expect</h4>
                <div className="dummy-list">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="dummy-list-item">
                      <div className="dummy-list-icon">
                        <span>{i}</span>
                      </div>
                      <div style={{ flex: 1 }}>
                        <div className="dummy-skeleton-line1"></div>
                        <div className="dummy-skeleton-line2"></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              
              <div className="dummy-sidebar-box">
                <h4 className="dummy-sidebar-title">Need early access?</h4>
                <p className="dummy-sidebar-text">Contact your system administrator to participate in the beta testing phase for this module.</p>
                <button className="dummy-button">
                  Request Access
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DummyPage;
