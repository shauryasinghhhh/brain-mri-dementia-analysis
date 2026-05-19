import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import Layout from '../components/Layout'
import { generateWeeklyPlan } from '../data/dietData'

const ALLERGY_OPTIONS = ['Nuts', 'Dairy', 'Gluten', 'Eggs', 'Seafood']

function getLatestSeverity() {
  try {
    const scans = JSON.parse(localStorage.getItem('vd_scans') || '[]')
    return scans[scans.length - 1]?.severity || 'Moderate'
  } catch {
    return 'Moderate'
  }
}

function normalizeAllergy(value) {
  return value
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase())
}

export default function Diet() {
  const { user } = useAuth()
  const [form, setForm] = useState({
    age: user?.age || '',
    weight: user?.weight || '',
    dietPreference: 'Veg',
    allergies: [],
  })
  const [plan, setPlan] = useState(null)
  const [loading, setLoading] = useState(false)
  const [activeDay, setActiveDay] = useState(0)
  const [customAllergy, setCustomAllergy] = useState('')
  const [error, setError] = useState(null)

  const toggleAllergy = (allergy) =>
    setForm((current) => ({
      ...current,
      allergies: current.allergies.includes(allergy)
        ? current.allergies.filter((item) => item !== allergy)
        : [...current.allergies, allergy],
    }))

  const addCustomAllergy = () => {
    const normalized = normalizeAllergy(customAllergy)
    if (!normalized) return

    setForm((current) => {
      if (current.allergies.some((item) => item.toLowerCase() === normalized.toLowerCase())) {
        return current
      }
      return { ...current, allergies: [...current.allergies, normalized] }
    })
    setCustomAllergy('')
  }

  const removeAllergy = (allergy) => {
    setForm((current) => ({
      ...current,
      allergies: current.allergies.filter((item) => item !== allergy),
    }))
  }

  const generate = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      await new Promise((resolve) => setTimeout(resolve, 1200))
      const severity = getLatestSeverity()
      const weekly = generateWeeklyPlan({ ...form, severity })
      setPlan(weekly)
      setActiveDay(0)
      localStorage.setItem('vd_diet_plan', JSON.stringify({
        plan: weekly,
        preference: form.dietPreference,
        allergies: form.allergies,
        severity,
        age: form.age,
        weight: form.weight,
        generatedAt: new Date().toISOString(),
      }))
    } catch (err) {
      setPlan(null)
      setError(err.message || 'Could not generate the meal plan.')
    } finally {
      setLoading(false)
    }
  }

  const mealIcons = { breakfast: 'Sun', lunch: 'Day', dinner: 'Moon' }
  const mealLabels = { breakfast: 'Breakfast', lunch: 'Lunch', dinner: 'Dinner' }

  return (
    <Layout>
      <div className="diet-page">
        <div className="page-header">
          <h2>Personalized Diet Planning</h2>
          <p>Generate a 7-day brain-health meal plan customized to your age, weight, dietary preference, and allergies.</p>
        </div>

        <div className="content-card">
          <h3 className="card-title">Your Diet Profile</h3>
          <form onSubmit={generate} className="diet-form">
            <div className="form-row">
              <div className="form-group">
                <label>Age (years)</label>
                <input
                  type="number"
                  min="18"
                  max="120"
                  value={form.age}
                  onChange={(e) => setForm((current) => ({ ...current, age: e.target.value }))}
                  placeholder="e.g. 65"
                  required
                />
              </div>
              <div className="form-group">
                <label>Weight (kg)</label>
                <input
                  type="number"
                  min="20"
                  max="300"
                  step="0.1"
                  value={form.weight}
                  onChange={(e) => setForm((current) => ({ ...current, weight: e.target.value }))}
                  placeholder="e.g. 70"
                  required
                />
              </div>
              <div className="form-group">
                <label>Diet Preference</label>
                <select value={form.dietPreference} onChange={(e) => setForm((current) => ({ ...current, dietPreference: e.target.value }))}>
                  <option>Veg</option>
                  <option>Non-Veg</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label>Allergies / Food Restrictions</label>
              <div className="allergy-chips">
                {ALLERGY_OPTIONS.map((allergy) => (
                  <button
                    key={allergy}
                    type="button"
                    className={`allergy-chip ${form.allergies.includes(allergy) ? 'selected' : ''}`}
                    onClick={() => toggleAllergy(allergy)}
                  >
                    {form.allergies.includes(allergy) ? '✓ ' : ''}{allergy}
                  </button>
                ))}
              </div>

              <div className="custom-allergy-row">
                <input
                  type="text"
                  value={customAllergy}
                  onChange={(e) => setCustomAllergy(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      addCustomAllergy()
                    }
                  }}
                  placeholder="Add custom allergy like Soy, Sesame, Shellfish"
                />
                <button type="button" className="btn-sm custom-allergy-btn" onClick={addCustomAllergy}>
                  Add
                </button>
              </div>

              {form.allergies.length > 0 && (
                <div className="selected-allergies">
                  {form.allergies.map((allergy) => (
                    <button
                      key={allergy}
                      type="button"
                      className="selected-allergy-tag"
                      onClick={() => removeAllergy(allergy)}
                      title="Remove allergy"
                    >
                      {allergy} ×
                    </button>
                  ))}
                </div>
              )}
            </div>

            {error && (
              <div className="training-error-banner" style={{ marginBottom: 0 }}>
                {error}
              </div>
            )}

            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? <><span className="btn-spinner" /> Generating Plan...</> : 'Generate Weekly Plan'}
            </button>
          </form>
        </div>

        {plan && (
          <div className="content-card">
            <h3 className="card-title">Your 7-Day Brain-Health Meal Plan</h3>
            <p className="card-sub">
              {form.dietPreference} diet - Age {form.age} - {form.weight}kg
              {form.allergies.length > 0 && ` - No: ${form.allergies.join(', ')}`}
            </p>

            <div className="day-tabs">
              {plan.map((dayPlan, index) => (
                <button
                  key={dayPlan.day}
                  className={`day-tab ${activeDay === index ? 'active' : ''}`}
                  onClick={() => setActiveDay(index)}
                >
                  {dayPlan.day.slice(0, 3)}
                </button>
              ))}
            </div>

            <div className="meals-grid">
              {['breakfast', 'lunch', 'dinner'].map((mealType) => {
                const meal = plan[activeDay][mealType]
                return (
                  <div className="meal-card" key={mealType}>
                    <div className="meal-header">
                      <span className="meal-icon">{mealIcons[mealType]}</span>
                      <span className="meal-type">{mealLabels[mealType]}</span>
                      <span className="meal-cal">{meal.calories} kcal</span>
                    </div>
                    <h4 className="meal-name">{meal.name}</h4>
                    <div className="meal-nutrients">
                      <span className="nutrient-tag">Data {meal.nutrients}</span>
                    </div>
                    <div className="meal-reason">
                      <span className="reason-icon">Brain</span>
                      <p>{meal.reason}</p>
                    </div>
                  </div>
                )
              })}
            </div>

            <div className="daily-summary">
              <div className="summary-item">
                <strong>
                  {['breakfast', 'lunch', 'dinner'].reduce((sum, mealType) => sum + plan[activeDay][mealType].calories, 0)} kcal
                </strong>
                <span>Total Daily Calories</span>
              </div>
              <div className="summary-item">
                <strong>{plan[activeDay].day}</strong>
                <span>Current Day</span>
              </div>
              <div className="summary-item">
                <strong>{form.dietPreference}</strong>
                <span>Diet Type</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  )
}
