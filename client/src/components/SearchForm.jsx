import { useState } from 'react'

// Quick-start keyword sets: the life events in the brief, plus three more that
// change who depends on someone's income or end their cover from work.
const PRESETS = {
  'New baby': ['just had a baby', 'our newborn', '#newborn'],
  'Buying a house': ['bought our first house', 'first time homebuyer', '#firsthome'],
  'Losing a parent': ['lost my dad', 'lost my mom', 'my father passed away'],
  'Starting a business': ['started my own business', 'launched my business', '#smallbusinessowner'],
  'Getting married': ['just got married', 'just got engaged', 'we got engaged'],
  'New job': ['started a new job', 'starting a new job', 'accepted a job offer'],
  Retiring: ['just retired', 'finally retired', 'officially retired'],
}

function SearchForm({ onSearch, isLoading }) {
  const [keywords, setKeywords] = useState([])
  const [input, setInput] = useState('')

  // Add whatever is typed in the box as a keyword (ignoring duplicates).
  function addKeyword() {
    const value = input.trim()
    if (value && !keywords.includes(value)) {
      setKeywords([...keywords, value])
    }
    setInput('')
  }

  function removeKeyword(keyword) {
    setKeywords(keywords.filter((k) => k !== keyword))
  }

  function applyPreset(name) {
    setKeywords(PRESETS[name])
  }

  function handleKeyDown(event) {
    // Enter or comma turns the typed text into a keyword chip.
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault()
      addKeyword()
    }
  }

  function handleSubmit(event) {
    event.preventDefault()
    // Include text still in the box, so the user doesn't have to press Enter first.
    const typed = input.trim()
    const all = typed && !keywords.includes(typed) ? [...keywords, typed] : keywords
    if (typed) {
      setKeywords(all)
      setInput('')
    }
    if (all.length > 0) {
      onSearch(all)
    }
  }

  return (
    <form className="search-form" onSubmit={handleSubmit}>
      <div className="presets">
        <span className="presets-label">Quick start:</span>
        {Object.keys(PRESETS).map((name) => (
          <button key={name} type="button" className="preset" onClick={() => applyPreset(name)}>
            {name}
          </button>
        ))}
      </div>

      <div className="keyword-box">
        {keywords.map((keyword) => (
          <span key={keyword} className="chip">
            {keyword}
            <button
              type="button"
              className="chip-remove"
              onClick={() => removeKeyword(keyword)}
              aria-label={`Remove ${keyword}`}
            >
              ×
            </button>
          </span>
        ))}
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={keywords.length ? 'Add another…' : 'Type a keyword or #hashtag, then press Enter'}
        />
      </div>

      <button type="submit" className="search-button" disabled={isLoading || (!keywords.length && !input.trim())}>
        {isLoading ? 'Searching…' : 'Search'}
      </button>
    </form>
  )
}

export default SearchForm
