import { useEffect, useState } from 'react';
import EquipmentCard from '../components/EquipmentCard';
import EQUIPMENT_CATEGORIES from '../constants/equipmentCategories';
import { getEquipmentList } from '../services/equipmentService';

const CATEGORIES = ['All', ...EQUIPMENT_CATEGORIES];

const INITIAL_FILTERS = {
  search: '',
  category: 'All',
  location: '',
  minPrice: '',
  maxPrice: '',
  available: '',
};

function EquipmentListPage() {
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState(INITIAL_FILTERS);
  const [equipment, setEquipment] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;

    async function loadEquipment() {
      try {
        setLoading(true);
        setError('');
        const data = await getEquipmentList(appliedFilters);
        if (isMounted) {
          setEquipment(data.equipment || []);
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadEquipment();

    return () => {
      isMounted = false;
    };
  }, [appliedFilters]);

  function handleChange(e) {
    const { name, value } = e.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
  }

  function handleApplyFilters(e) {
    e.preventDefault();
    setAppliedFilters(filters);
  }

  function handleReset() {
    setFilters(INITIAL_FILTERS);
    setAppliedFilters(INITIAL_FILTERS);
  }

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1>Available Farm Equipment</h1>
          <p className="page-subtitle">
            Search and filter agricultural machinery by category, location, and
            daily rental price.
          </p>
        </div>
      </div>

      <form onSubmit={handleApplyFilters} className="filter-panel">
        <div className="filter-grid">
          <div className="form-group">
            <label htmlFor="filter-search">Search</label>
            <input
              id="filter-search"
              name="search"
              type="text"
              value={filters.search}
              onChange={handleChange}
              placeholder="Tractor, sprayer, rotavator..."
            />
          </div>

          <div className="form-group">
            <label htmlFor="filter-category">Category</label>
            <select
              id="filter-category"
              name="category"
              value={filters.category}
              onChange={handleChange}
            >
              {CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="filter-location">Location</label>
            <input
              id="filter-location"
              name="location"
              type="text"
              value={filters.location}
              onChange={handleChange}
              placeholder="City or district"
            />
          </div>

          <div className="form-group">
            <label htmlFor="filter-minPrice">Min Price (&#8377;/day)</label>
            <input
              id="filter-minPrice"
              name="minPrice"
              type="number"
              min="0"
              value={filters.minPrice}
              onChange={handleChange}
              placeholder="0"
            />
          </div>

          <div className="form-group">
            <label htmlFor="filter-maxPrice">Max Price (&#8377;/day)</label>
            <input
              id="filter-maxPrice"
              name="maxPrice"
              type="number"
              min="0"
              value={filters.maxPrice}
              onChange={handleChange}
              placeholder="5000"
            />
          </div>

          <div className="form-group">
            <label htmlFor="filter-available">Availability</label>
            <select
              id="filter-available"
              name="available"
              value={filters.available}
              onChange={handleChange}
            >
              <option value="">All</option>
              <option value="true">Available Only</option>
              <option value="false">Unavailable Only</option>
            </select>
          </div>
        </div>

        <div className="filter-actions">
          <button type="submit" className="btn btn-primary btn-sm">
            Apply Filters
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="btn btn-outline btn-sm"
          >
            Reset
          </button>
        </div>
      </form>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <p className="status-message">Loading equipment...</p>
      ) : equipment.length === 0 ? (
        <div className="empty-state">
          <h2>No equipment found</h2>
          <p>
            Try adjusting your search or filter options, or check back after
            owners add listings.
          </p>
        </div>
      ) : (
        <div className="equipment-grid">
          {equipment.map((item) => (
            <EquipmentCard key={item._id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}

export default EquipmentListPage;
