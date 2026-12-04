ALTER TABLE properties
  ADD CONSTRAINT properties_non_residential_room_counts
  CHECK (
    property_type::text NOT IN (
      'residential_plot',
      'commercial_plot',
      'agricultural_land',
      'industrial_plot',
      'office',
      'shop',
      'warehouse',
      'factory',
      'building',
      'other_commercial'
    )
    OR (bedrooms = 0 AND bathrooms = 0)
  );
