// Manufacturer registry. One entry per company, referenced by id from parts.
// A name ships only with a source tying it to the component (spec §6.5).
export const players = {
  flender: {
    id: 'flender',
    name: 'Flender (Winergy)',
    country: 'Germany',
    note: 'Gearboxes and drivetrain components across several OEM platforms.',
    source: { label: 'Flender wind gearboxes', url: 'https://www.flender.com/' },
    verifiedOn: '2026-12',
  },
  zf: {
    id: 'zf',
    name: 'ZF Wind Power',
    country: 'Belgium',
    note: 'Gearboxes and yaw/pitch drives.',
    source: { label: 'ZF Wind Power', url: 'https://www.zf.com/windpower/' },
    verifiedOn: '2026-12',
  },
  skf: {
    id: 'skf',
    name: 'SKF',
    country: 'Sweden',
    note: 'Main shaft, pitch and yaw bearings.',
    source: { label: 'SKF wind energy', url: 'https://www.skf.com/group/industries/energy/wind-energy' },
    verifiedOn: '2026-12',
  },
  abb: {
    id: 'abb',
    name: 'ABB',
    country: 'Switzerland',
    note: 'Generators, converters and transformers.',
    source: { label: 'ABB wind power', url: 'https://new.abb.com/industries/energy-and-utilities/wind' },
    verifiedOn: '2026-12',
  },
  vestas: {
    id: 'vestas',
    name: 'Vestas',
    country: 'Denmark',
    note: 'Turbine OEM with in-house blade and nacelle production.',
    source: { label: 'Vestas', url: 'https://www.vestas.com/' },
    verifiedOn: '2026-12',
  },
  infineon: {
    id: 'infineon',
    name: 'Infineon',
    country: 'Germany',
    note: 'IGBT modules for wind converters.',
    source: { label: 'Infineon wind', url: 'https://www.infineon.com/cms/en/applications/renewables/wind/' },
    verifiedOn: '2026-12',
  },
}
