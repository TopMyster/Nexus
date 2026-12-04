import { useEffect, useState, useRef } from 'react'
import AISearch from './AISearch'
import { IoSearch } from "react-icons/io5";
import { FaRegTrashCan } from "react-icons/fa6";
import { IoIosArrowBack, IoIosSettings } from "react-icons/io";
import { motion, AnimatePresence } from "motion/react"

type Shortcut = {title: string, url: string}

export default function App() {
  const [searchQuery, setSearchQuery] = useState("")
  const [isQuestion, setIsQuestion] = useState(false)
  const [isSettings, setIsSettings] = useState(false)
  const [newShortcutTitle, setNewShortcutTitle] = useState("")
  const [newShortcutUrl, setNewShortcutUrl] = useState("")
  const [shortcuts, setShortcuts] = useState<Shortcut[]>(JSON.parse(localStorage.getItem("shortcuts") || "[]"))
  const [apiKey, setApiKey] = useState<string>(localStorage.getItem("api_key") || "")

  const hasSearched = useRef(false)

  useEffect(() => {
    if (hasSearched.current) return

    const path = window.location.pathname
    if (path && path !== "/search/") {
      const urlQuery = decodeURIComponent(path.slice(8)).trim()

      if (urlQuery) {
        hasSearched.current = true
        setSearchQuery(urlQuery)
        search(urlQuery)
      }
    }
  }, [])

  function handleBack() {
    window.history.pushState({}, "", "/")
    hasSearched.current = false
    setIsQuestion(false)
    setSearchQuery("")
  }

  async function search(query: string) {
    const trimmedQuery = query.trim()
    if (!trimmedQuery) return

    const urlLike = /^(https?:\/\/)?([\da-z.-]+)\.([a-z.]{2,6})([\/\w .-]*)*\/?$/i.test(trimmedQuery)
    if (urlLike) {
      try {
       const hasProtocol = /^https?:\/\//i.test(query.trim())
       const testedURL: URL = new URL(hasProtocol ? query.trim() : `https://${query.trim()}`)

       if (testedURL.hostname.split("."). length > 1) {
        window.location.href = testedURL.toString()
        return
       }
      } catch(e) {
        console.error(e)
      }
    }

    const isAIQuestion = await checkQuestion(query)

    setSearchQuery(query)
    setIsQuestion(isAIQuestion)

    if (!isAIQuestion) {
      window.location.href = `https://www.google.com/search?q=${encodeURIComponent(query)}`
    }
  }

  async function checkQuestion(query: string) {
    const prompt =
    `
          You are a search intent classifier. Decide if a query needs a conversational AI response ("true") or standard web search results ("false").

          Classify as "true" if the user is:
          - Asking a question (with or without a question mark, e.g., "is X safe", "why does X happen", "can I use X")
          - Requesting advice, an explanation, a comparison, a recommendation, or a specific link

          Classify as "false" if the user is:
          - Typing keywords, a topic, a brand/entity name, or a local/real-time lookup with no question or request

          Examples:
            Query: "is guitar considered hard to learn" -> true
            Query: "learning guitar" -> false
            Query: "how do i fix a leaky faucet" -> true
            Query: "leaky faucet repair" -> false
            Query: "python vs javascript for web dev" -> true
            Query: "python javascript" -> false
            Query: "best budget wireless earbuds" -> true
            Query: "wireless earbuds" -> false
            Query: "give the link to a fast food site" -> true
            Query: "fast food near me" -> false
            Query: "weather in Tokyo" -> false
            Query: "ladybird browser" -> false

          Output ONLY "true" or "false".
    `
    try {
      const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          models: [
            'openai/gpt-4o-mini',
            'meta-llama/llama-3.1-8b-instruct'
          ],
          max_tokens: 2,
          temperature: 0,
          messages: [
            {
              role: 'system',
              content: prompt
            },
            {
              role: 'user',
              content: query
            }
          ],
        }),
      })

    const data = await response.json()
    const result = (data.choices[0].message.content || data.choices[0].message.reasoning || "").toLowerCase()
    return result.includes("true")

    } catch(error) {
      console.error(error)
      return false
    }
  }

  function fixUrl(url: string) {
    const trimmed = url.trim()
    if (!trimmed) return trimmed
    return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
  }
  function addShortcut() {
    const updated = [...shortcuts, {title: newShortcutTitle, url: newShortcutUrl}]
    setShortcuts(updated)
    localStorage.setItem("shortcuts", JSON.stringify(updated))
    setNewShortcutTitle("")
    setNewShortcutUrl("")
  }

  function removeShortcut(title: string, url: string) {
    const updated = shortcuts.filter((sc) => !(sc.title === title && sc.url === url))
    setShortcuts(updated)
    localStorage.setItem("shortcuts", JSON.stringify(updated))
  }

  return (
    <AnimatePresence>
      {isQuestion ? (
          <>
            <motion.button whileHover={{ scale: 1.1, opacity: 1 }} whileTap={{ scale: 0.95, opacity: 0.5 }} className="back-btn" onClick={() => {handleBack()}}><IoIosArrowBack size={25}/></motion.button>
            <AISearch query={searchQuery} api_key={apiKey || ""}/>
          </>
      ) : (
        <>
          <motion.h1 key={"logo"} initial={{ scale: 1.3 }} animate={{ scale: 1 }} whileTap={{ scale: 0.8 }} className='logo' onClick={() => {window.open("https://github.com/TopMyster/Nexus","_blank")}}>Nexus</motion.h1>
          <motion.div key={"search-box"}  className='search-box' initial={{ scale: 0.7, opacity: 0, boxShadow: "0px 16px 32px rgba(0, 0, 0, 0.048)" }} animate={{ scale: 1, opacity: 1 }} whileHover={{ boxShadow: "0px 16px 32px rgba(0, 0, 0, 0.08)" }}>
            <input key={"search-input"} autoComplete="on"  placeholder='Search anything...' value={searchQuery} onChange={(e) => {setSearchQuery(e.target.value)}} onKeyDown={(e) => {if (e.key === "Enter") {search(e.currentTarget.value)}}}/>
            <motion.button key={"search-submit"}  initial={{ scale: 1.05 }} whileTap={{ scale: 0.85, filter: "blur(2px)" }} onClick={() => {search(searchQuery)}}>
              <motion.span key={"shimmer"} className='shimmer'/>
              <div key={"btn-txt"} style={{ display: 'flex', flexDirection: "row", gap: 3 }}>
                <IoSearch key={"search-icon"} size={15}/>Search
              </div>
            </motion.button>
          </motion.div>
            {!apiKey ? <motion.h5 key={"api-key-question"} initial={{ scale: 1, opacity: 1 }} exit={{ opacity: 0, scale: 0.2 }} style={{ opacity: 0.6 }}>Please enter settings to configure your API Key</motion.h5> : null}
          <motion.div className='shortcuts' key={"shortcuts"}>
            {shortcuts.map((sc, i) => (
                <motion.div key={i} initial={{ y: 50, scale: 0.6 }} animate={{ y: 0, scale: 1 }} whileTap={{ scale: 0.8 }} className='shortcut'>
                  <a href={fixUrl(sc.url)} key={"shortcut-url"} target='_self'>
                    <img key={"shortcut-image"} src={`https://www.google.com/s2/favicons?domain=${sc.url}`}/>
                    <h5 key={"shortcut-title"}>{sc.title}</h5>
                  </a>
                  <FaRegTrashCan key={"trash-icon"} opacity={0.5} size={15} onClick={() => removeShortcut(sc.title, sc.url)}/>
                </motion.div>
            ))}
          </motion.div>
          <motion.button key={"settings-btn"} className='settings-button' style={{ opacity: isSettings ? 0.8 : 0.3 }} initial={{ scale: 0.8, opacity: 0.3 }} animate={{ scale: 1 }} whileTap={{ scale: 0.8, opacity: 1 }} onClick={() => {setIsSettings(!isSettings)}}>
            <div key={"settingsbtn-div"}  style={{ display: 'flex', flexDirection: "row", gap: 2 }}>
              <IoIosSettings key={"setting-icon"} size={22}/>
            </div>
          </motion.button>
        </>
      )}
      {isSettings && !isQuestion && (
        <motion.div key={"settings"}  className='settings' initial={{ y: 100 ,scale: 1.2, opacity: 0, filter: "blur(5px)" }} animate={{ y: 0, scale: 1, opacity: 1, filter: "none" }} exit={{ scale: 0.6, opacity: 0 }}>
          <div>
            <h3 key={"or-header"}  style={{ margin: "0px 5px 0px" }}>OpenRouter</h3>
            <h5 key={"or-smalltxt"}  style={{ margin: "8px 0px 25px", opacity: 0.5, fontWeight: 400 }}>Please enter your API Key in settings</h5>
          </div>
          <input key={"or-input"}  placeholder='Type in your API Key' onChange={(e) => {setApiKey(e.target.value); localStorage.setItem("api_key", e.target.value)}}/>
          <h3>Add a Shortcut</h3>
          <div>
            <input placeholder='Enter Title'value={newShortcutTitle} onChange={(e) => {setNewShortcutTitle(e.target.value)}}/>
            <input placeholder='Enter URL' value={newShortcutUrl} onChange={(e) => {setNewShortcutUrl(e.target.value)}}/>
            <button onClick={addShortcut}>Add</button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
