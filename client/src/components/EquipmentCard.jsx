import { Link } from 'react-router-dom';
import placeholderImg from '../assets/equipment-placeholder.svg';

function EquipmentCard({ item }) {
  const imageSrc = item.imageUrl || placeholderImg;

  return (
    <article className="equipment-card">
      <div className="equipment-image-wrap">
        <img
          src={imageSrc}
          alt={item.name}
          className="equipment-image"
          onError={(e) => {
            e.currentTarget.src = placeholderImg;
          }}
        />
        <span
          className={`availability-badge ${
            item.available ? 'available' : 'unavailable'
          }`}
        >
          {item.available ? 'Available' : 'Unavailable'}
        </span>
      </div>

      <div className="equipment-card-body">
        <span className="category-tag">{item.category}</span>
        <h3 className="equipment-title">{item.name}</h3>
        <p className="equipment-location">{item.location}</p>
        <p className="equipment-desc">{item.description}</p>

        <div className="equipment-card-footer">
          <div className="equipment-price">
            <strong>&#8377;{item.pricePerDay}</strong>
            <span> / day</span>
          </div>
          <Link to={`/equipment/${item._id}`} className="btn btn-primary btn-sm">
            {item.available ? 'Book Now' : 'View Details'}
          </Link>
        </div>
      </div>
    </article>
  );
}

export default EquipmentCard;
