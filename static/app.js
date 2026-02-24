document.addEventListener('DOMContentLoaded', () => {
    // ─── State ────────────────────────────────────────────────────────────────
    const state = {
        mode: 'document', // 'document' | 'topic'
        questionType: 'written', // 'written' | 'mcq'
        difficulty: 'medium',
        count: 6,
        file: null,
        topic: '',
        questions: [], // for written
        mcqs: [], // for mcq
        currentIndex: 0,
        isEvaluating: false,
        sessionLog: [], // {q, answer, score, weak, tip, skipped, confidence, timeTaken, mcqCorrect}
        scores: [],
        timerInterval: null,
        questionStartTime: null,
        totalStartTime: null,
        confidence: 0,
    }

    // ─── DOM Refs ─────────────────────────────────────────────────────────────
    const startContainer = document.getElementById('start-container')
    const vivaContainer = document.getElementById('viva-container')
    const summaryContainer = document.getElementById('summary-container')

    const tabBtns = document.querySelectorAll('.tab-btn')
    const tabContents = document.querySelectorAll('.tab-content')
    const tabSwitcher = document.getElementById('tabSwitcher')

    const dropZone = document.getElementById('drop-zone')
    const pdfInput = document.getElementById('pdfFile')
    const filePreview = document.getElementById('file-preview')
    const fileNameDisplay = document.getElementById('file-name')
    const removeFileBtn = document.getElementById('remove-file')
    const btnUpload = document.getElementById('btn-upload')

    const topicInput = document.getElementById('topicInput')
    const btnTopic = document.getElementById('btn-topic')

    const startLoader = document.getElementById('start-loader')
    const loaderText = document.getElementById('loader-text')

    // Viva
    const modeIndicator = document.getElementById('mode-indicator')
    const qtypeIndicator = document.getElementById('qtype-indicator')
    const progressBar = document.getElementById('progress-bar')
    const progressText = document.getElementById('progress-text')
    const questionText = document.getElementById('question-text')
    const hintBox = document.getElementById('hint-box')
    const hintTextEl = document.getElementById('hint-text')
    const runningScore = document.getElementById('running-score')
    const questionTimer = document.getElementById('question-timer')

    // Written
    const writtenSection = document.getElementById('written-section')
    const answerText = document.getElementById('answerText')
    const btnSubmitAnswer = document.getElementById('btn-submit-answer')
    const submitLoader = document.getElementById('submit-loader')
    const btnHint = document.getElementById('btn-hint')
    const btnSkip = document.getElementById('btn-skip')

    // MCQ
    const mcqSection = document.getElementById('mcq-section')
    const mcqOptions = document.getElementById('mcq-options')
    const btnHintMcq = document.getElementById('btn-hint-mcq')
    const btnSkipMcq = document.getElementById('btn-skip-mcq')

    // Result
    const resultCard = document.getElementById('result-card')
    const scoreDisplay = document.getElementById('score-display')
    const feedbackBrief = document.getElementById('result-feedback-brief')
    const feedbackDetailed = document.getElementById('result-feedback')
    const weakAreaEl = document.getElementById('result-weak-area')
    const improvTipEl = document.getElementById('result-improvement-tip')
    const btnNextQuestion = document.getElementById('btn-next-question')

    // Controls
    const btnRestart = document.getElementById('btn-restart')
    const btnCopyQuestion = document.getElementById('btn-copy-question')

    // Summary
    const summaryItems = document.getElementById('summary-items')
    const summaryAvgScore = document.getElementById('summary-avg-score')
    const summaryTotalQ = document.getElementById('summary-total-q')
    const summarySkipped = document.getElementById('summary-skipped')
    const summaryTime = document.getElementById('summary-time')
    const btnExportPDF = document.getElementById('btn-export-pdf')
    const btnNewSession = document.getElementById('btn-new-session')

    // Config
    document.querySelectorAll('.diff-btn').forEach((b) =>
        b.addEventListener('click', () => {
            document.querySelectorAll('.diff-btn').forEach((x) => x.classList.remove('active-diff'))
            b.classList.add('active-diff')
            state.difficulty = b.dataset.diff
        }),
    )

    document.querySelectorAll('.count-btn').forEach((b) =>
        b.addEventListener('click', () => {
            document
                .querySelectorAll('.count-btn')
                .forEach((x) => x.classList.remove('active-count'))
            b.classList.add('active-count')
            state.count = parseInt(b.dataset.count)
        }),
    )

    document.querySelectorAll('.qtype-btn').forEach((b) =>
        b.addEventListener('click', () => {
            document
                .querySelectorAll('.qtype-btn')
                .forEach((x) => x.classList.remove('active-qtype'))
            b.classList.add('active-qtype')
            state.questionType = b.dataset.type
        }),
    )

    // Topic chips
    document.querySelectorAll('.topic-chip').forEach((chip) => {
        chip.addEventListener('click', () => {
            topicInput.value = chip.dataset.topic
            state.topic = chip.dataset.topic
            btnTopic.disabled = false
        })
    })

    // Confidence buttons
    document.querySelectorAll('.conf-btn').forEach((b) =>
        b.addEventListener('click', () => {
            state.confidence = parseInt(b.dataset.conf)
            document.querySelectorAll('.conf-btn').forEach((x, i) => {
                x.style.opacity = i < state.confidence ? '1' : '0.35'
            })
        }),
    )

    // ─── Tab Switching ────────────────────────────────────────────────────────
    tabBtns.forEach((btn) =>
        btn.addEventListener('click', () => {
            tabBtns.forEach((b) => {
                b.classList.remove('active-tab', 'bg-indigo-50', 'text-indigo-700', 'shadow-sm')
                b.classList.add('text-slate-500')
            })
            btn.classList.remove('text-slate-500')
            btn.classList.add('active-tab', 'bg-indigo-50', 'text-indigo-700', 'shadow-sm')
            const target = btn.dataset.target
            tabContents.forEach((c) => c.classList.add('hidden'))
            document.getElementById(target).classList.remove('hidden')
            state.mode = target === 'pdf-tab' ? 'document' : 'topic'
        }),
    )

    // ─── PDF Logic ────────────────────────────────────────────────────────────
    dropZone.addEventListener('click', () => pdfInput.click())
    dropZone.addEventListener('dragover', (e) => {
        e.preventDefault()
        dropZone.classList.add('border-indigo-400', 'bg-indigo-50')
    })
    dropZone.addEventListener('dragleave', () =>
        dropZone.classList.remove('border-indigo-400', 'bg-indigo-50'),
    )
    dropZone.addEventListener('drop', (e) => {
        e.preventDefault()
        dropZone.classList.remove('border-indigo-400', 'bg-indigo-50')
        if (e.dataTransfer.files.length) handleFileSelection(e.dataTransfer.files[0])
    })
    pdfInput.addEventListener('change', (e) => {
        if (e.target.files.length) handleFileSelection(e.target.files[0])
    })
    removeFileBtn.addEventListener('click', () => {
        state.file = null
        pdfInput.value = ''
        dropZone.classList.remove('hidden')
        filePreview.classList.add('hidden')
        filePreview.classList.remove('flex')
        btnUpload.disabled = true
    })

    function handleFileSelection(file) {
        if (file.type !== 'application/pdf') {
            alert('PDF files only.')
            return
        }
        if (file.size > 10 * 1024 * 1024) {
            alert('File must be under 10MB.')
            return
        }
        state.file = file
        fileNameDisplay.textContent = file.name
        dropZone.classList.add('hidden')
        filePreview.classList.remove('hidden')
        filePreview.classList.add('flex')
        btnUpload.disabled = false
    }

    // ─── Topic Input ──────────────────────────────────────────────────────────
    topicInput.addEventListener('input', (e) => {
        state.topic = e.target.value.trim()
        btnTopic.disabled = state.topic.length < 3
    })

    // ─── API Calls ────────────────────────────────────────────────────────────
    btnUpload.addEventListener('click', async () => {
        if (!state.file) return
        const formData = new FormData()
        formData.append('file', state.file)
        formData.append('difficulty', state.difficulty)
        formData.append('count', state.count)
        formData.append('question_type', state.questionType)
        showStartLoader(`Analyzing PDF in ${state.difficulty} mode...`)
        try {
            const res = await fetch('/upload', { method: 'POST', body: formData })
            if (!res.ok) throw new Error(await res.text())
            const data = await res.json()
            initializeViva(data, 'document')
        } catch (err) {
            console.error(err)
            alert('Error processing PDF. Try again.')
            hideStartLoader()
        }
    })

    btnTopic.addEventListener('click', async () => {
        if (!state.topic) return
        showStartLoader(
            `Generating ${state.difficulty} ${state.questionType.toUpperCase()} questions...`,
        )
        try {
            const res = await fetch('/generate-topic', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    topic: state.topic,
                    difficulty: state.difficulty,
                    count: state.count,
                    question_type: state.questionType,
                }),
            })
            if (!res.ok) throw new Error(await res.text())
            const data = await res.json()
            initializeViva(data, 'topic')
        } catch (err) {
            console.error(err)
            alert('Error generating questions. Try again.')
            hideStartLoader()
        }
    })

    // ─── Viva Init ────────────────────────────────────────────────────────────
    function initializeViva(data, mode) {
        state.mode = mode
        state.currentIndex = 0
        state.sessionLog = []
        state.scores = []
        state.totalStartTime = Date.now()

        const qt = data.question_type || 'written'
        state.questionType = qt

        if (qt === 'mcq') {
            state.mcqs = data.mcqs || []
            if (!state.mcqs.length) {
                alert('No MCQs generated. Try again.')
                hideStartLoader()
                return
            }
        } else {
            state.questions = data.questions || []
            if (!state.questions.length) {
                alert('No questions generated. Try again.')
                hideStartLoader()
                return
            }
        }

        startContainer.classList.add('hidden')
        vivaContainer.classList.remove('hidden')

        modeIndicator.textContent = mode === 'document' ? '📄 PDF' : `🧠 ${state.topic}`
        qtypeIndicator.textContent = qt === 'mcq' ? '🔘 MCQ' : '✍️ Written'

        if (qt === 'mcq') {
            writtenSection.classList.add('hidden')
            mcqSection.classList.remove('hidden')
        } else {
            writtenSection.classList.remove('hidden')
            mcqSection.classList.add('hidden')
        }

        displayCurrentQuestion()
    }

    function totalQuestions() {
        return state.questionType === 'mcq' ? state.mcqs.length : state.questions.length
    }

    function displayCurrentQuestion() {
        hintBox.classList.add('hidden')
        hintTextEl.textContent = ''
        state.confidence = 0
        document.querySelectorAll('.conf-btn').forEach((b) => (b.style.opacity = '0.35'))

        // Update progress
        const total = totalQuestions()
        const pct = (state.currentIndex / total) * 100
        progressBar.style.width = pct + '%'
        progressText.textContent = `Question ${state.currentIndex + 1} of ${total}`

        // Update running score
        if (state.scores.length) {
            const avg = (state.scores.reduce((a, b) => a + b, 0) / state.scores.length).toFixed(1)
            runningScore.textContent = `Avg: ${avg}/10`
        } else {
            runningScore.textContent = 'Avg: —'
        }

        // Fade question text
        questionText.classList.remove('fade-in')
        void questionText.offsetWidth
        questionText.classList.add('fade-in')

        if (state.questionType === 'mcq') {
            const mcq = state.mcqs[state.currentIndex]
            questionText.textContent = mcq.question
            renderMCQOptions(mcq)
        } else {
            questionText.textContent = state.questions[state.currentIndex]
            answerText.value = ''
            answerText.disabled = false
            btnSubmitAnswer.disabled = true
            resultCard.classList.add('hidden')
        }

        // Start timer
        startTimer()
    }

    // ─── Timer ────────────────────────────────────────────────────────────────
    function startTimer() {
        clearInterval(state.timerInterval)
        state.questionStartTime = Date.now()
        state.timerInterval = setInterval(() => {
            const elapsed = Math.floor((Date.now() - state.questionStartTime) / 1000)
            const m = Math.floor(elapsed / 60)
                .toString()
                .padStart(1, '0')
            const s = (elapsed % 60).toString().padStart(2, '0')
            questionTimer.textContent = `⏱ ${m}:${s}`
        }, 500)
    }

    function stopTimer() {
        clearInterval(state.timerInterval)
        return Math.floor((Date.now() - state.questionStartTime) / 1000)
    }

    // ─── MCQ Rendering ───────────────────────────────────────────────────────
    function renderMCQOptions(mcq) {
        mcqOptions.innerHTML = ''
        const labels = ['A', 'B', 'C', 'D']
        labels.forEach((label) => {
            const btn = document.createElement('button')
            btn.className =
                'mcq-option w-full text-left px-4 py-3 rounded-xl border border-slate-200 text-sm bg-white hover:border-indigo-400 hover:bg-indigo-50 transition-all font-medium text-slate-700'
            btn.innerHTML = `<span class="inline-flex items-center justify-center w-6 h-6 rounded-full bg-slate-100 text-xs font-bold mr-3">${label}</span>${mcq.options[label]}`
            btn.addEventListener('click', () => handleMCQAnswer(label, mcq, btn))
            mcqOptions.appendChild(btn)
        })
    }

    function handleMCQAnswer(chosen, mcq, clickedBtn) {
        const timeTaken = stopTimer()
        const isCorrect = chosen === mcq.correct
        const score = isCorrect ? 10 : 0
        state.scores.push(score)

        // Visual feedback
        document.querySelectorAll('.mcq-option').forEach((b) => {
            b.disabled = true
            const lbl = b.querySelector('span').textContent
            if (lbl === mcq.correct) {
                b.className =
                    'mcq-option w-full text-left px-4 py-3 rounded-xl border text-sm font-medium border-emerald-400 bg-emerald-50 text-emerald-800'
            } else if (lbl === chosen && !isCorrect) {
                b.className =
                    'mcq-option w-full text-left px-4 py-3 rounded-xl border text-sm font-medium border-red-400 bg-red-50 text-red-800'
            }
        })

        // Show explanation
        const expDiv = document.createElement('div')
        expDiv.className = `mt-3 p-3 rounded-lg text-sm font-medium ${isCorrect ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-red-50 text-red-800 border border-red-200'}`
        expDiv.innerHTML = `${isCorrect ? '✅ Correct!' : `❌ Incorrect. Correct: <strong>${mcq.correct}</strong>`}<br><span class="font-normal">${mcq.explanation || ''}</span>`
        mcqOptions.appendChild(expDiv)

        // Log session
        state.sessionLog.push({
            q: mcq.question,
            answer: `Chose: ${chosen} — ${mcq.options[chosen]}`,
            score,
            skipped: false,
            timeTaken,
            mcqCorrect: isCorrect,
            weak: isCorrect ? 'None' : 'MCQ Recall',
            tip: isCorrect ? 'Keep it up!' : `Review: ${mcq.correct} — ${mcq.options[mcq.correct]}`,
        })

        // Auto-advance after delay
        setTimeout(() => advanceQuestion(), 1600)
    }

    // ─── Written Submit ───────────────────────────────────────────────────────
    answerText.addEventListener('input', (e) => {
        btnSubmitAnswer.disabled = e.target.value.trim().length < 5 || state.isEvaluating
    })

    btnSubmitAnswer.addEventListener('click', async () => {
        const answer = answerText.value.trim()
        if (!answer || state.isEvaluating) return
        const timeTaken = stopTimer()
        state.isEvaluating = true
        answerText.disabled = true
        btnSubmitAnswer.disabled = true
        btnSubmitAnswer.querySelector('span').textContent = 'Reviewing...'
        submitLoader.style.display = 'flex'

        try {
            const res = await fetch('/evaluate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    question: state.questions[state.currentIndex],
                    answer,
                    mode: state.mode,
                }),
            })
            if (!res.ok) throw new Error(await res.text())
            const ev = await res.json()
            state.scores.push(ev.score)
            state.sessionLog.push({
                q: state.questions[state.currentIndex],
                answer,
                score: ev.score,
                weak: ev.weak_area,
                tip: ev.improvement_tip,
                skipped: false,
                timeTaken,
                confidence: state.confidence,
            })
            showWrittenResult(ev)
        } catch (err) {
            console.error(err)
            alert('Evaluation error. Try again.')
            state.isEvaluating = false
            answerText.disabled = false
            btnSubmitAnswer.disabled = false
            btnSubmitAnswer.querySelector('span').textContent = 'Submit'
            submitLoader.style.display = 'none'
        }
    })

    function showWrittenResult(ev) {
        state.isEvaluating = false
        btnSubmitAnswer.querySelector('span').textContent = 'Submit'
        submitLoader.style.display = 'none'

        let colorClass = 'from-red-500 to-orange-500'
        let brief = 'Needs improvement.'
        if (ev.score >= 8) {
            colorClass = 'from-emerald-400 to-teal-500'
            brief = 'Excellent answer! 🎉'
        } else if (ev.score >= 5) {
            colorClass = 'from-amber-400 to-orange-400'
            brief = 'Good effort, room to improve.'
        }

        scoreDisplay.className = `text-4xl font-black bg-clip-text text-transparent bg-gradient-to-br ${colorClass}`
        scoreDisplay.textContent = ev.score
        feedbackBrief.textContent = brief
        feedbackDetailed.textContent = ev.feedback
        weakAreaEl.textContent = ev.weak_area !== 'None' ? ev.weak_area : '✓ Solid'
        improvTipEl.textContent = ev.improvement_tip

        const total = totalQuestions()
        btnNextQuestion.textContent = state.currentIndex === total - 1 ? 'Finish →' : 'Next →'

        resultCard.classList.remove('hidden')
    }

    btnNextQuestion.addEventListener('click', advanceQuestion)

    function advanceQuestion() {
        const total = totalQuestions()
        if (state.currentIndex < total - 1) {
            state.currentIndex++
            displayCurrentQuestion()
        } else {
            showSummary()
        }
    }

    // ─── Skip ─────────────────────────────────────────────────────────────────
    function skipQuestion() {
        const timeTaken = stopTimer()
        const q =
            state.questionType === 'mcq'
                ? state.mcqs[state.currentIndex].question
                : state.questions[state.currentIndex]
        state.sessionLog.push({
            q,
            answer: '(Skipped)',
            score: 0,
            skipped: true,
            timeTaken,
            weak: '—',
            tip: 'Review this topic',
        })
        advanceQuestion()
    }
    btnSkip.addEventListener('click', skipQuestion)
    btnSkipMcq.addEventListener('click', skipQuestion)

    // ─── Hint ─────────────────────────────────────────────────────────────────
    async function fetchHint() {
        const q =
            state.questionType === 'mcq'
                ? state.mcqs[state.currentIndex].question
                : state.questions[state.currentIndex]
        hintTextEl.textContent = 'Thinking...'
        hintBox.classList.remove('hidden')
        try {
            const res = await fetch('/hint', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ question: q, mode: state.mode }),
            })
            const data = await res.json()
            hintTextEl.textContent = data.hint
        } catch {
            hintTextEl.textContent = 'Hint unavailable.'
        }
    }
    btnHint.addEventListener('click', fetchHint)
    btnHintMcq.addEventListener('click', fetchHint)

    // ─── Copy Question ────────────────────────────────────────────────────────
    btnCopyQuestion.addEventListener('click', () => {
        navigator.clipboard.writeText(questionText.textContent).then(() => {
            btnCopyQuestion.title = 'Copied!'
            setTimeout(() => (btnCopyQuestion.title = 'Copy question'), 1500)
        })
    })

    // ─── Quit/Restart ─────────────────────────────────────────────────────────
    btnRestart.addEventListener('click', () => {
        if (confirm('Quit this session?')) showSummary()
    })

    // ─── Summary ──────────────────────────────────────────────────────────────
    function showSummary() {
        stopTimer()
        vivaContainer.classList.add('hidden')
        summaryContainer.classList.remove('hidden')

        const total = state.sessionLog.length
        const skipped = state.sessionLog.filter((l) => l.skipped).length
        const scored = state.sessionLog.filter((l) => !l.skipped)
        const avg = scored.length
            ? (scored.reduce((a, b) => a + b.score, 0) / scored.length).toFixed(1)
            : 0
        const mins = ((Date.now() - state.totalStartTime) / 60000).toFixed(1)

        summaryAvgScore.textContent = avg + '/10'
        summaryTotalQ.textContent = total
        summarySkipped.textContent = skipped
        summaryTime.textContent = mins

        summaryItems.innerHTML = ''
        state.sessionLog.forEach((log, i) => {
            const div = document.createElement('div')
            div.className = 'p-4 hover:bg-slate-50'
            const scoreColor = log.skipped
                ? 'text-slate-400'
                : log.score >= 7
                  ? 'text-emerald-600'
                  : log.score >= 4
                    ? 'text-amber-500'
                    : 'text-red-500'
            div.innerHTML = `
                <div class="flex justify-between items-start gap-3">
                    <div class="flex-1 min-w-0">
                        <p class="text-xs font-semibold text-slate-400 mb-0.5">Q${i + 1}</p>
                        <p class="text-sm font-medium text-slate-800 truncate">${log.q}</p>
                        <p class="text-xs text-slate-500 mt-1 truncate">${log.answer}</p>
                        ${log.skipped ? '' : `<p class="text-xs text-slate-400 mt-1">⚠ ${log.weak} • 📖 ${log.tip}</p>`}
                    </div>
                    <div class="text-right shrink-0">
                        <span class="text-lg font-bold ${scoreColor}">${log.skipped ? '—' : log.score + '/10'}</span>
                        <p class="text-xs text-slate-400">${log.timeTaken}s</p>
                    </div>
                </div>`
            summaryItems.appendChild(div)
        })
    }

    // ─── Export PDF ───────────────────────────────────────────────────────────
    btnExportPDF.addEventListener('click', () => {
        const { jsPDF } = window.jspdf
        const doc = new jsPDF()
        const topic = state.mode === 'topic' ? state.topic : 'Document Upload'

        doc.setFontSize(18)
        doc.setTextColor(67, 56, 202)
        doc.text('AI Viva Simulator — Session Report', 15, 20)

        doc.setFontSize(10)
        doc.setTextColor(100, 100, 100)
        doc.text(`Topic: ${topic}`, 15, 30)
        doc.text(
            `Difficulty: ${state.difficulty}  |  Type: ${state.questionType.toUpperCase()}  |  Date: ${new Date().toLocaleDateString()}`,
            15,
            36,
        )

        const scored = state.sessionLog.filter((l) => !l.skipped)
        const avg = scored.length
            ? (scored.reduce((a, b) => a + b.score, 0) / scored.length).toFixed(1)
            : 0
        doc.setFontSize(12)
        doc.setTextColor(0, 0, 0)
        doc.text(
            `Average Score: ${avg}/10   |   Questions: ${state.sessionLog.length}   |   Skipped: ${state.sessionLog.filter((l) => l.skipped).length}`,
            15,
            46,
        )

        let y = 58
        state.sessionLog.forEach((log, i) => {
            if (y > 270) {
                doc.addPage()
                y = 20
            }
            doc.setFontSize(9)
            doc.setTextColor(80, 80, 80)
            doc.text(`Q${i + 1}: ${log.q.substring(0, 90)}`, 15, y)
            y += 6
            doc.setTextColor(30, 30, 30)
            doc.text(`Answer: ${log.answer.substring(0, 90)}`, 18, y)
            y += 6
            if (!log.skipped) {
                doc.setTextColor(
                    log.score >= 7 ? 22 : 185,
                    log.score >= 7 ? 163 : 100,
                    log.score >= 7 ? 74 : 0,
                )
                doc.text(`Score: ${log.score}/10  |  Weak: ${log.weak}`, 18, y)
                y += 6
                doc.setTextColor(100)
                doc.text(`Tip: ${log.tip.substring(0, 90)}`, 18, y)
            } else {
                doc.setTextColor(150)
                doc.text('(Skipped)', 18, y)
            }
            y += 10
        })

        const filename = `viva-report-${topic.replace(/[^a-z0-9]/gi, '-').substring(0, 30)}-${Date.now()}.pdf`
        doc.save(filename)
    })

    btnNewSession.addEventListener('click', resetApp)

    // ─── Helpers ─────────────────────────────────────────────────────────────
    function showStartLoader(text) {
        tabContents.forEach((c) => c.classList.add('hidden'))
        tabSwitcher.classList.add('hidden')
        document.getElementById('config-panel').classList.add('hidden')
        startLoader.style.display = 'block'
        loaderText.textContent = text
    }

    function hideStartLoader() {
        startLoader.style.display = 'none'
        tabSwitcher.classList.remove('hidden')
        document.getElementById('config-panel').classList.remove('hidden')
        const activeBtn = document.querySelector('.active-tab')
        const target = activeBtn ? activeBtn.dataset.target : 'pdf-tab'
        tabContents.forEach((c) => c.classList.add('hidden'))
        document.getElementById(target).classList.remove('hidden')
    }

    function resetApp() {
        stopTimer()
        Object.assign(state, {
            questions: [],
            mcqs: [],
            currentIndex: 0,
            sessionLog: [],
            scores: [],
            isEvaluating: false,
            confidence: 0,
        })
        summaryContainer.classList.add('hidden')
        vivaContainer.classList.add('hidden')
        startContainer.classList.remove('hidden')
        resultCard.classList.add('hidden')
        answerText.value = ''
        runningScore.textContent = 'Avg: —'
        questionTimer.textContent = '⏱ 0:00'
        hideStartLoader()
    }
})
