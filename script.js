const API = "https://site-visualizer-txcm.vercel.app";

const sortsToCompareSelectDiv = document.getElementById("sortsToCompareSelectDiv");

const sortAlgorithms = [
    { name: "bubble", title: "Пузырьковая сортировка", title_en: "Bubble Sort"},
    { name: "insertion", title: "Сортировка вставками", title_en: "Insertion Sort"},
    { name: "merge", title: "Сортировка слиянием", title_en: "Merge Sort"},
    { name: "quick", title: "Быстрая сортировка", title_en: "Quick Sort"}
]

let selectedAlgorithms = [];

let sortCheckboxes = {};

function updateSelectDiv() {
    sortsToCompareSelectDiv.innerHTML = '';
    
    sortAlgorithms.forEach(algorithm => {
        const label = document.createElement("label");
        label.classList.add('checkbox-label');

        const input = document.createElement("input");
        input.classList.add('algorithm-checkbox');
        input.type = 'checkbox';
        input.value = algorithm.name;

        input.addEventListener("change", () => {
            if (input.checked) {
                if (!selectedAlgorithms.some(e => e.name == algorithm.name)) {
                    selectedAlgorithms.push(algorithm);
                }
            }
            else {
                selectedAlgorithms = selectedAlgorithms.filter(e => e.name !== algorithm.name)
            }
            updateSortCards();
        })

        const span = document.createElement("span");
        span.textContent = `${algorithm.title} (${algorithm.title_en})`;

        label.append(input);
        label.append(span);

        sortsToCompareSelectDiv.append(label);
        sortCheckboxes[algorithm.name] = input;
    })
}

updateSelectDiv();

const arrSizeInput = document.getElementById("arrSizeInput");
const generateArrayButton = document.getElementById("generateArrayButton");
const startSortingButton = document.getElementById("startSortingButton");
const stopSortingButton = document.getElementById("stopSortingButton");
const resetButton = document.getElementById("resetButton");
const sortsList = document.getElementById("sortsList");
const speedSelect = document.getElementById("speedSelect");

let randomArray = null;
let arrayMax = 30;
let isStopped = false;
let lastSelectedArrSize = 10;

function updateSortCards() {
    sortsList.innerHTML = '';
    if (randomArray != null && randomArray.length > 0)
        selectedAlgorithms.forEach(algorithm => {
            const element = createSortCard(algorithm);
            sortsList.append(element);
        })
}

function createSortCard(algorithm) {
    const card = document.createElement("div");
    card.className = "sort-card";

    // --- Header ---
    const header = document.createElement("div");
    header.className = "sort-card-header";

    const titleContainer = document.createElement("div");
    titleContainer.className = "sort-card-title";

    const title = document.createElement("span");
    title.textContent = algorithm.title;

    titleContainer.appendChild(title);

    const status = document.createElement("div");
    status.className = "sort-status";
    status.id = `status-${algorithm.name}`;
    status.textContent = "Готов";

    header.appendChild(titleContainer);
    header.appendChild(status);

    // --- Array Container ---
    const arrayContainer = document.createElement("div");
    arrayContainer.className = "array-container";
    arrayContainer.id = `array-${algorithm.name}`;

    const max = Math.max(...randomArray);
    const showNumbers = shouldShowNumbers(randomArray.length);

    if (!showNumbers) {
        arrayContainer.classList.add('hide-numbers');
    }

    randomArray.forEach((h, i) => {
        const bar = document.createElement("div");
        bar.className = "array-bar";
        bar.style.height = `${h / max * 100}%`;
        
        const numberLabel = document.createElement("div");
        numberLabel.className = "array-bar-number";
        if (!showNumbers) {
            numberLabel.classList.add('hidden');
        }
        numberLabel.textContent = h;
        bar.appendChild(numberLabel);
        
        arrayContainer.appendChild(bar);
    });

    // --- Stats Container ---
    const statsContainer = document.createElement("div");
    statsContainer.className = "stats-container";

    const stats = [
        { label: "Время (мс)",      id: `time-${algorithm.name}` },
        { label: "Время анимации (с)",      id: `time-animation-${algorithm.name}` },
        { label: "Сравнений",       id: `comparisons-${algorithm.name}` },
        { label: "Обменов",         id: `swaps-${algorithm.name}` },
        { label: "Шаг",             id: `step-${algorithm.name}` }
    ];

    const firstRow = document.createElement("div");
    firstRow.classList.add("stats-row-top");

    const secondRow = document.createElement("div");
    secondRow.classList.add("stats-row-bottom");

    stats.forEach((stat, i) => {
        const item = document.createElement("div");
        item.className = `stat-item`;

        const statLabel = document.createElement("div");
        statLabel.className = "stat-label";
        statLabel.textContent = stat.label;

        const statValue = document.createElement("div");
        statValue.className = "stat-value";
        statValue.id = stat.id;
        statValue.textContent = "0";

        item.appendChild(statLabel);
        item.appendChild(statValue);

        if (i < 3) {
            firstRow.appendChild(item);
        }
        else {
            secondRow.appendChild(item);
        }
    });

    statsContainer.appendChild(firstRow);
    statsContainer.appendChild(secondRow);

    // Собираем всё вместе
    card.appendChild(header);
    card.appendChild(arrayContainer);
    card.appendChild(statsContainer);

    return card;
}

function setStatus(algorithm, text, className = null) {
    const statusElement = document.getElementById(`status-${algorithm.name}`);

    statusElement.textContent = text;
    statusElement.className = "sort-status";
    if (className != null) statusElement.classList.add(className);
}

arrSizeInput.addEventListener("change", () => {
    if (arrSizeInput.value > 100) {
        arrSizeInput.value = 100;
    }
    else if (arrSizeInput.value < 10) {
        arrSizeInput.value = 10;
    }
})

generateArrayButton.addEventListener("click", async () => {
    lastSelectedArrSize = parseInt(arrSizeInput.value);
    const response = await fetch(`${API}/generate_array?size=${parseInt(arrSizeInput.value)}`, {
        method: "POST"
    })

    const data = await response.json();
    randomArray = data;
    arrayMax = Math.max(...randomArray);
    
    if (randomArray.length > 0) {
        startSortingButton.disabled = false;
        stopSortingButton.disabled = false;
        resetButton.disabled = false;
    }
    if (selectedAlgorithms.length <= 0) {
        sortCheckboxes["bubble"].checked = true;
        if (!selectedAlgorithms.some(e => e.name == "bubble")) {
            selectedAlgorithms.push(sortAlgorithms.find(al => al.name == "bubble"));
        }
    }
    updateSortCards();
})

startSortingButton.addEventListener("click", async () => {
    startSorting();
});

speedSelect.addEventListener("change", () => {
    Object.keys(animationIntervals).forEach(key => {
        clearInterval(animationIntervals[key])
    });
    activeAlgorithms.forEach((algorithm) => {
        startAnimation(algorithm.name);
    });
})

const sortingData = {}
const animationIntervals = {}
const currentSteps = {}
let activeAlgorithms = [];
let timers = {};

async function startSorting() {
    activeAlgorithms = [];

    const promises = [];

    selectedAlgorithms.forEach(algorithm => promises.push(startSortingUnit(algorithm)));

    await Promise.all(promises);
    
    activeAlgorithms.forEach((algorithm) => {
        
        setStatus(algorithm, "Сортировка...", "sorting")
        toggleSortCheckboxes(true);
        toggleGenerateAndStartButtons(true);

        const timer = new easytimer.Timer();
        timer.start();
        timers[algorithm.name] = timer;
        startAnimation(algorithm.name);
    })
}

async function startSortingUnit(algorithm) {
    setStatus(algorithm, "Загрузка...", "sorting")
    const response = await fetch(`${API}/sort`, {
        method: "POST",
        headers: {"Content-Type":"application/json"},
        body: JSON.stringify({ algorithm: algorithm.name, array: Array.from(randomArray) })
    })

    if (!response.ok) {
        setStatus(algorithm, "Ошибка", "error")
        return;
    }

    activeAlgorithms.push(algorithm);
    const data = await response.json();

    sortingData[algorithm.name] = data;
    currentSteps[algorithm.name] = 0;

    document.getElementById(`time-${algorithm.name}`)
        .textContent = data.time_ms;
    document.getElementById(`comparisons-${algorithm.name}`)
        .textContent = data.comparisons;
    document.getElementById(`swaps-${algorithm.name}`)
        .textContent = data.swaps;
    setStatus(algorithm, "Ждем остальных...", "sorting")
}

function startAnimation(algorithm) {
    const data = sortingData[algorithm]

    const speed = parseInt(speedSelect.value);

    animationIntervals[algorithm] = setInterval(() => {
        if (isStopped) return;

        const step = currentSteps[algorithm];

        if (step >= data.steps.length) {
            clearInterval(animationIntervals[algorithm]);
            checkSortsToEnd()
            return;
        }

        const currentStep = data.steps[step];

        updateArray(algorithm, currentStep.array, currentStep.highlights);

        currentSteps[algorithm] = currentSteps[algorithm] + 1;
        document.getElementById(`step-${algorithm}`).textContent = 
            `${step + 1}/${data.steps.length}`;

        const timer = timers[algorithm].getTimeValues();
        const seconds = timer.seconds + timer.minutes * 60;
        document.getElementById(`time-animation-${algorithm}`).textContent =
            `${seconds}`;
    }, speed)
}

function updateArray(algorithm, array, highlights) {
    const arrayContainer = document.getElementById(`array-${algorithm}`);
    
    const currentBars = Array.from(arrayContainer.children);
    
    const oldPositions = new Map();
    currentBars.forEach((bar, index) => {
        const value = parseInt(bar.querySelector('.array-bar-number').textContent);
        oldPositions.set(value, index);
    });
    
    arrayContainer.innerHTML = '';
    
    array.forEach((h, newIndex) => {
        const bar = document.createElement("div");
        bar.className = "array-bar";
        
        if (highlights.comparing && highlights.comparing.some(e => e == newIndex)) {
            bar.classList.add("comparing");
        }
        else if (highlights.sorted && highlights.sorted.some(e => e == newIndex)) {
            bar.classList.add("sorted");
        }
        
        bar.style.height = `${h / arrayMax * 100}%`;
        
        const numberLabel = document.createElement("div");
        numberLabel.className = "array-bar-number";
        numberLabel.textContent = h;
        bar.appendChild(numberLabel);
        
        const oldIndex = oldPositions.get(h);
        if (oldIndex !== undefined && oldIndex !== newIndex) {
            bar.classList.add("moving");
            const offset = (oldIndex - newIndex) * 100;
            bar.style.transform = `translateX(${offset}%)`;
            
            setTimeout(() => {
                bar.style.transform = 'translateX(0)';
            }, 10);
        }
        
        arrayContainer.appendChild(bar);
    });
}

function checkSortsToEnd() {
    let isEnded = true;
    activeAlgorithms.forEach(algorithm => {
        const step = currentSteps[algorithm.name];
        if (step < sortingData[algorithm.name].steps.length) isEnded = false;
        else { 
            setStatus(algorithm, "Завершено", "ended")
            timers[algorithm.name].stop();
        }
    })

    if (isEnded) {
        console.log("ended")
        //toggleSortCheckboxes(false);
        stopSortingButton.disabled = true;
    }
}

// Reset button
resetButton.addEventListener("click", () => {
    Object.keys(animationIntervals).forEach(key => {
        clearInterval(animationIntervals[key]);
    });
    toggleGenerateAndStartButtons(false);
    toggleSortCheckboxes(false);
    updateSortCards();
    stopSortingButton.disabled = false;

})

// Stop button
stopSortingButton.addEventListener("click", () => {
    if (isStopped) {
        stopSortingButton.textContent = "⏸ Пауза";
    }
    else {
        stopSortingButton.textContent = "▶ Возобновить";

    }
    isStopped = !isStopped
})

function toggleSortCheckboxes(mode) {
    Object.keys(sortCheckboxes).forEach(key => {
        const ch = sortCheckboxes[key];
        if (mode != null) ch.disabled = mode;
        else ch.disabled = !ch.disabled;
    })
}

function toggleGenerateAndStartButtons(mode) {
    generateArrayButton.disabled = mode == null ? !generateArrayButton.disabled : mode;
    startSortingButton.disabled = mode == null ? !startSortingButton.disabled : mode;
}

function getNumberVisibilityLimit() {
    const sortCount = selectedAlgorithms.length;
    if (sortCount === 0) return 55;
    if (sortCount === 1) return 55;
    if (sortCount === 2) return 35;
    if (sortCount === 3) return 25;
    return 20;
}

function shouldShowNumbers(arraySize) {
    return arraySize <= getNumberVisibilityLimit();
}