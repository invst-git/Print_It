import React from 'react';
import '../styles/VendorCard.css'; // Import our new stylesheet

// Import Material UI Icons
import StorefrontIcon from '@mui/icons-material/Storefront';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import PhoneIcon from '@mui/icons-material/Phone';
import EmailIcon from '@mui/icons-material/Email';

const VendorCard = ({ vendor, onOrderNowClick }) => {
  return (
    <div className="vendor-card">
      <div className="vendor-card__img"></div>
      
      <div className="vendor-card__avatar">
        <StorefrontIcon className="icon" />
      </div>

      <div className="vendor-card__title">{vendor.business_name}</div>
      
      <div className="vendor-card__info">
        <div className="info-item">
          <LocationOnIcon className="icon" />
          <span>{vendor.address}</span>
        </div>
        <div className="info-item">
          <PhoneIcon className="icon" />
          <span>{vendor.contact_phone}</span>
        </div>
        <div className="info-item">
          <EmailIcon className="icon" />
          <span>{vendor.contact_email}</span>
        </div>
      </div>
      
      <button className="vendor-card__btn" onClick={() => onOrderNowClick(vendor)}>
        Order Now
      </button>
    </div>
  );
};

export default VendorCard;
