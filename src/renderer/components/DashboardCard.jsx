
import React from 'react';

const DashboardCard = ({ icon, title, value, color }) => {
  return (
    <div className="card p-3">
      <div className="d-flex align-items-center">
        <div className={`me-3 text-${color}`}>
          {icon}
        </div>
        <div>
          <h5>{title}</h5>
          <p className="mb-0">{value}</p>
        </div>
      </div>
    </div>
  );
};

export default DashboardCard;
