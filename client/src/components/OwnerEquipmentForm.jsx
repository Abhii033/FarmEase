import EQUIPMENT_CATEGORIES from '../constants/equipmentCategories';

function OwnerEquipmentForm({
  formData,
  editingId,
  formError,
  formSuccess,
  savingEquipment,
  onChange,
  onSubmit,
  onCancelEdit,
}) {
  return (
    <div className="form-card">
      <h2>{editingId ? 'Edit Equipment' : 'Add New Equipment'}</h2>

      {formError && <div className="alert alert-error">{formError}</div>}
      {formSuccess && (
        <div className="alert alert-success">{formSuccess}</div>
      )}

      <form onSubmit={onSubmit} className="form-stack">
        <div className="form-group">
          <label htmlFor="eq-name">Equipment Name</label>
          <input
            id="eq-name"
            name="name"
            type="text"
            value={formData.name}
            onChange={onChange}
            placeholder="John Deere 5050D Tractor"
            required
          />
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="eq-category">Category</label>
            <select
              id="eq-category"
              name="category"
              value={formData.category}
              onChange={onChange}
            >
              {EQUIPMENT_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="eq-price">Price Per Day (&#8377;)</label>
            <input
              id="eq-price"
              name="pricePerDay"
              type="number"
              min="1"
              value={formData.pricePerDay}
              onChange={onChange}
              placeholder="1800"
              required
            />
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="eq-location">Location</label>
          <input
            id="eq-location"
            name="location"
            type="text"
            value={formData.location}
            onChange={onChange}
            placeholder="Nashik, Maharashtra"
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="eq-image">Image URL (Optional)</label>
          <input
            id="eq-image"
            name="imageUrl"
            type="url"
            value={formData.imageUrl}
            onChange={onChange}
            placeholder="https://example.com/tractor.jpg"
          />
        </div>

        <div className="form-group">
          <label htmlFor="eq-desc">Description</label>
          <textarea
            id="eq-desc"
            name="description"
            rows="3"
            value={formData.description}
            onChange={onChange}
            placeholder="Describe horsepower, condition, and suitable farm tasks..."
            required
          />
        </div>

        <label className="checkbox-row">
          <input
            type="checkbox"
            name="available"
            checked={formData.available}
            onChange={onChange}
          />
          <span>Available for rental</span>
        </label>

        <div className="filter-actions">
          <button
            type="submit"
            className="btn btn-primary btn-sm"
            disabled={savingEquipment}
          >
            {savingEquipment
              ? 'Saving...'
              : editingId
              ? 'Update Equipment'
              : 'Add Equipment'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={onCancelEdit}
              className="btn btn-outline btn-sm"
            >
              Cancel Edit
            </button>
          )}
        </div>
      </form>
    </div>
  );
}

export default OwnerEquipmentForm;
