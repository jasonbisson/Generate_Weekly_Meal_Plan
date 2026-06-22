// Global state
let currentPlan = {}; // Structure: { week_num: { day_id: recipe_id } }
let activeTab = 'planner';
let shoppingView = 'combined';

// Default Days of the Week and their categories
const SLOT_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday'];
const SLOT_CATEGORIES = ['chicken', 'pasta', 'shrimp', 'vegetarian'];

// DOM Elements
const navItems = document.querySelectorAll('.nav-item');
const tabPanels = document.querySelectorAll('.tab-panel');
const btnGenerate = document.getElementById('btn-generate');
const btnClear = document.getElementById('btn-clear');
const statRepeats = document.getElementById('stat-repeats');
const statBalance = document.getElementById('stat-balance');
const recipeSearch = document.getElementById('recipe-search');
const recipesGrid = document.getElementById('recipes-grid');
const filterBtns = document.querySelectorAll('.tag-btn');
const shoppingListWeeks = document.getElementById('shopping-list-weeks');
const customNotes = document.getElementById('custom-notes');

// Modal Elements
const recipeSelectModal = document.getElementById('recipe-select-modal');
const modalRecipeList = document.getElementById('modal-recipe-list');
const modalSearch = document.getElementById('modal-search');
const modalCloseBtns = document.querySelectorAll('.modal-close');
const pdfModal = document.getElementById('pdf-modal');
const pdfFrame = document.getElementById('pdf-frame');
const pdfModalTitle = document.getElementById('pdf-modal-title');
const pdfExternalLink = document.getElementById('pdf-external-link');

// Modal state
let activeEditSlot = null; // { week, dayIndex }
let modalFilterQuery = '';

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
    loadPlan();
    initEventListeners();
    renderPlanner();
    renderRecipesBrowser();
    renderShoppingList();
    updateStats();
});

// Event Listeners
function initEventListeners() {
    // Navigation Tabs
    navItems.forEach(item => {
        item.addEventListener('click', () => {
            const tab = item.getAttribute('data-tab');
            switchTab(tab);
        });
    });

    // Plan Actions
    btnGenerate.addEventListener('click', () => {
        generateFullPlan();
        savePlan();
        renderPlanner();
        renderShoppingList();
        updateStats();
    });

    btnClear.addEventListener('click', () => {
        if (confirm('Are you sure you want to clear the current plan?')) {
            clearPlan();
            savePlan();
            renderPlanner();
            renderShoppingList();
            updateStats();
        }
    });

    // Recipes Search & Filter
    recipeSearch.addEventListener('input', (e) => {
        renderRecipesBrowser(e.target.value, getActiveRecipeFilter());
    });

    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            renderRecipesBrowser(recipeSearch.value, btn.getAttribute('data-filter'));
        });
    });

    // Modal Search
    modalSearch.addEventListener('input', (e) => {
        modalFilterQuery = e.target.value;
        renderModalRecipeList();
    });

    // Modal Show All Toggle
    document.getElementById('modal-show-all').addEventListener('change', () => {
        renderModalRecipeList();
    });

    // Close Modals
    modalCloseBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            recipeSelectModal.classList.remove('active');
            pdfModal.classList.remove('active');
            // Reset iframe src to stop PDF rendering
            pdfFrame.src = '';
        });
    });

    // Close modal on outside click
    window.addEventListener('click', (e) => {
        if (e.target === recipeSelectModal) {
            recipeSelectModal.classList.remove('active');
        }
        if (e.target === pdfModal) {
            pdfModal.classList.remove('active');
            pdfFrame.src = '';
        }
    });

    // Custom notes saving
    customNotes.addEventListener('input', () => {
        localStorage.setItem('meal_planner_notes', customNotes.value);
    });
    
    // Load custom notes
    const savedNotes = localStorage.getItem('meal_planner_notes');
    if (savedNotes) {
        customNotes.value = savedNotes;
    }

    // Select All
    document.getElementById('btn-select-all').addEventListener('click', () => {
        const checkboxes = document.querySelectorAll('.shopping-week-section input[type="checkbox"]');
        const checkedItems = JSON.parse(localStorage.getItem('shopping_checked_items') || '{}');
        checkboxes.forEach(cb => {
            cb.checked = true;
            checkedItems[cb.id] = true;
            if (cb.nextElementSibling) {
                cb.nextElementSibling.style.color = 'var(--text-muted)';
                cb.nextElementSibling.style.textDecoration = 'line-through';
            }
        });
        localStorage.setItem('shopping_checked_items', JSON.stringify(checkedItems));
    });

    // Deselect All
    document.getElementById('btn-deselect-all').addEventListener('click', () => {
        const checkboxes = document.querySelectorAll('.shopping-week-section input[type="checkbox"]');
        const checkedItems = JSON.parse(localStorage.getItem('shopping_checked_items') || '{}');
        checkboxes.forEach(cb => {
            cb.checked = false;
            delete checkedItems[cb.id];
            if (cb.nextElementSibling) {
                cb.nextElementSibling.style.color = 'var(--text-primary)';
                cb.nextElementSibling.style.textDecoration = 'none';
            }
        });
        localStorage.setItem('shopping_checked_items', JSON.stringify(checkedItems));
    });

    // Shopping list view toggle
    document.querySelectorAll('.view-toggle-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.view-toggle-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            shoppingView = btn.getAttribute('data-view');
            renderShoppingList();
        });
    });

    // Open Export List Modal
    document.getElementById('btn-export-list').addEventListener('click', () => {
        const checkedBoxes = document.querySelectorAll('.shopping-week-section input[type="checkbox"]:checked');
        
        if (checkedBoxes.length === 0) {
            alert('Please check the ingredients you want to export first.');
            return;
        }

        let body = `My Gourmet Meal Planner - Shopping List (${shoppingView === 'combined' ? 'Combined' : 'By Meal'})\n`;
        body += `========================================================\n\n`;

        if (shoppingView === 'combined') {
            const grouped = {};
            
            checkedBoxes.forEach(cb => {
                const weekNum = cb.getAttribute('data-week') || '1';
                const dept = cb.getAttribute('data-dept') || 'Other';
                const ingredient = cb.getAttribute('data-ingredient') || '';
                const meals = cb.getAttribute('data-meals') || '';
                
                if (!grouped[weekNum]) {
                    grouped[weekNum] = {};
                }
                if (!grouped[weekNum][dept]) {
                    grouped[weekNum][dept] = [];
                }
                grouped[weekNum][dept].push({ name: ingredient, meals: meals });
            });

            Object.keys(grouped).sort().forEach(weekNum => {
                body += `WEEK ${weekNum}\n`;
                body += `-------\n`;
                
                const depts = Object.keys(grouped[weekNum]).sort();
                depts.forEach(dept => {
                    body += `[${dept.toUpperCase()}]\n`;
                    grouped[weekNum][dept].sort((a, b) => a.name.localeCompare(b.name)).forEach(item => {
                        body += `• ${item.name} (${item.meals})\n`;
                    });
                    body += `\n`;
                });
                body += `\n`;
            });
        } else {
            // Grouped by week, then by meal, then by department
            const grouped = {};
            
            checkedBoxes.forEach(cb => {
                const weekNum = cb.getAttribute('data-week') || '1';
                const mealName = cb.getAttribute('data-meal-name') || 'Other Meal';
                const dept = cb.getAttribute('data-dept') || 'Other';
                const ingredient = cb.getAttribute('data-ingredient') || '';
                
                if (!grouped[weekNum]) {
                    grouped[weekNum] = {};
                }
                if (!grouped[weekNum][mealName]) {
                    grouped[weekNum][mealName] = {};
                }
                if (!grouped[weekNum][mealName][dept]) {
                    grouped[weekNum][mealName][dept] = [];
                }
                grouped[weekNum][mealName][dept].push(ingredient);
            });

            Object.keys(grouped).sort().forEach(weekNum => {
                body += `WEEK ${weekNum}\n`;
                body += `-------\n`;
                
                const meals = Object.keys(grouped[weekNum]).sort();
                meals.forEach(mealName => {
                    body += `📍 ${mealName.toUpperCase()}\n`;
                    const depts = Object.keys(grouped[weekNum][mealName]).sort();
                    depts.forEach(dept => {
                        body += `  [${dept.toUpperCase()}]\n`;
                        grouped[weekNum][mealName][dept].sort().forEach(ingName => {
                            body += `  • ${ingName}\n`;
                        });
                    });
                    body += `\n`;
                });
                body += `\n`;
            });
        }

        // Add custom notes if any exist
        const notesValue = customNotes.value.trim();
        if (notesValue) {
            body += `ADDITIONAL NOTES\n`;
            body += `----------------\n`;
            body += notesValue + `\n\n`;
        }

        body += `---\nGenerated from Gourmet Meal Planner.`;

        // Load into textarea and open modal
        document.getElementById('export-text-area').value = body;
        document.getElementById('export-list-modal').classList.add('active');
    });

    // Copy to Clipboard
    document.getElementById('btn-copy-clipboard').addEventListener('click', () => {
        const text = document.getElementById('export-text-area').value;
        navigator.clipboard.writeText(text).then(() => {
            const btn = document.getElementById('btn-copy-clipboard');
            const oldText = btn.innerHTML;
            btn.innerHTML = 'Copied! ✓';
            btn.style.backgroundColor = 'var(--color-primary)';
            btn.style.color = '#0f172a';
            
            setTimeout(() => {
                btn.innerHTML = oldText;
                btn.style.backgroundColor = '';
                btn.style.color = '';
            }, 2000);
        }).catch(err => {
            console.error('Failed to copy text: ', err);
            alert('Failed to copy to clipboard. Please copy manually from the text box.');
        });
    });

    // Download as .txt File
    document.getElementById('btn-download-txt').addEventListener('click', () => {
        const text = document.getElementById('export-text-area').value;
        
        const blob = new Blob([text], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'shopping_list.txt';
        a.click();
        URL.revokeObjectURL(url);

        const btn = document.getElementById('btn-download-txt');
        const oldText = btn.innerHTML;
        btn.innerHTML = 'Downloaded! ✓';
        btn.style.backgroundColor = 'var(--color-primary)';
        btn.style.color = '#0f172a';
        
        setTimeout(() => {
            btn.innerHTML = oldText;
            btn.style.backgroundColor = '';
            btn.style.color = '';
        }, 2000);
    });
}

// Switch between tabs
function switchTab(tab) {
    activeTab = tab;
    
    navItems.forEach(item => {
        if (item.getAttribute('data-tab') === tab) {
            item.classList.add('active');
        } else {
            item.classList.remove('active');
        }
    });

    tabPanels.forEach(panel => {
        if (panel.id === `tab-${tab}`) {
            panel.classList.add('active');
        } else {
            panel.classList.remove('active');
        }
    });

    // Refresh contents if needed
    if (tab === 'shopping') {
        renderShoppingList();
    }
}

// Active Recipe Filter helper
function getActiveRecipeFilter() {
    const activeBtn = document.querySelector('.tag-btn.active');
    return activeBtn ? activeBtn.getAttribute('data-filter') : 'all';
}

// Generate Full Plan
function generateFullPlan() {
    currentPlan = {};
    const usedRecipeIds = new Set();

    for (let w = 1; w <= 4; w++) {
        currentPlan[w] = {};
        
        for (let d = 0; d < 4; d++) {
            const category = SLOT_CATEGORIES[d];
            const recipe = pickUnusedRecipe(category, usedRecipeIds);
            if (recipe) {
                currentPlan[w][d] = recipe.id;
                usedRecipeIds.add(recipe.id);
            } else {
                // If we ran out of unique recipes, clear used list and try again or allow repeats
                // (should not happen with our count, but good safeguard)
                const fallbackRecipe = pickRecipeWithMinimalRepeats(category, w, currentPlan);
                if (fallbackRecipe) {
                    currentPlan[w][d] = fallbackRecipe.id;
                } else {
                    currentPlan[w][d] = null;
                }
            }
        }
    }
}

// Pick an unused recipe for a category
function pickUnusedRecipe(category, usedSet) {
    const candidates = RECIPES.filter(r => r.categories.includes(category) && !usedSet.has(r.id) && r.id !== 'Fresh Egg Pasta Dough Using Food Processor');
    if (candidates.length === 0) return null;
    const randomIndex = Math.floor(Math.random() * candidates.length);
    return candidates[randomIndex];
}

// Fallback logic to pick recipe with minimal repeats
function pickRecipeWithMinimalRepeats(category, currentWeek, plan) {
    const candidates = RECIPES.filter(r => r.categories.includes(category) && r.id !== 'Fresh Egg Pasta Dough Using Food Processor');
    if (candidates.length === 0) return null;

    // Filter out recipes used in current week, or week-1, week+1
    const forbiddenIds = new Set();
    const adjacentWeeks = [currentWeek - 1, currentWeek, currentWeek + 1];
    
    adjacentWeeks.forEach(w => {
        if (plan[w]) {
            Object.values(plan[w]).forEach(id => {
                if (id) forbiddenIds.add(id);
            });
        }
    });

    const goodCandidates = candidates.filter(r => !forbiddenIds.has(r.id));
    if (goodCandidates.length > 0) {
        return goodCandidates[Math.floor(Math.random() * goodCandidates.length)];
    }
    
    // Total fallback - just pick random candidate
    return candidates[Math.floor(Math.random() * candidates.length)];
}

// Clear plan
function clearPlan() {
    currentPlan = {
        1: { 0: null, 1: null, 2: null, 3: null },
        2: { 0: null, 1: null, 2: null, 3: null },
        3: { 0: null, 1: null, 2: null, 3: null },
        4: { 0: null, 1: null, 2: null, 3: null }
    };
}

// Save Plan to localStorage
function savePlan() {
    localStorage.setItem('weekly_meal_plan', JSON.stringify(currentPlan));
}

// Load Plan from localStorage
function loadPlan() {
    const saved = localStorage.getItem('weekly_meal_plan');
    if (saved) {
        currentPlan = JSON.parse(saved);
    } else {
        // Auto-generate on first load
        generateFullPlan();
        savePlan();
    }
}

// Render Planner Grid
function renderPlanner() {
    for (let w = 1; w <= 4; w++) {
        const weekSlotsContainer = document.querySelector(`#week-${w} .week-slots`);
        if (!weekSlotsContainer) continue;
        
        weekSlotsContainer.innerHTML = '';
        
        for (let d = 0; d < 4; d++) {
            const dayName = SLOT_DAYS[d];
            const category = SLOT_CATEGORIES[d];
            const recipeId = currentPlan[w]?.[d];
            const recipe = RECIPES.find(r => r.id === recipeId);

            const slotCard = document.createElement('div');
            slotCard.className = 'slot-card';
            
            if (recipe) {
                slotCard.innerHTML = `
                    <div class="slot-header">
                        <span class="day-badge">${dayName}</span>
                        <span class="category-tag ${category}">${category}</span>
                    </div>
                    <div class="recipe-name" onclick="viewRecipePdf('${recipe.id}')">${recipe.name}</div>
                    <div class="slot-actions">
                        <button class="slot-btn btn-shuffle-slot" onclick="shuffleSlot(${w}, ${d})" title="Shuffle Slot">
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/></svg>
                        </button>
                        <button class="slot-btn btn-edit-slot" onclick="openEditSlotModal(${w}, ${d})" title="Change Meal">
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="16 3 21 8 8 21 3 21 3 16 16 3"></polygon></svg>
                        </button>
                    </div>
                `;
            } else {
                slotCard.innerHTML = `
                    <div class="slot-header">
                        <span class="day-badge">${dayName}</span>
                        <span class="category-tag ${category}">${category}</span>
                    </div>
                    <div class="recipe-name empty-slot">No meal selected</div>
                    <div class="slot-actions">
                        <button class="slot-btn btn-edit-slot" onclick="openEditSlotModal(${w}, ${d})" title="Select Meal">
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="16 3 21 8 8 21 3 21 3 16 16 3"></polygon></svg>
                        </button>
                    </div>
                `;
            }
            weekSlotsContainer.appendChild(slotCard);
        }
    }

    // Set listener on week shufflers
    document.querySelectorAll('.btn-shuffle-week').forEach(btn => {
        btn.onclick = (e) => {
            const w = parseInt(btn.getAttribute('data-week'));
            shuffleWeek(w);
        };
    });
}

// Shuffle an individual slot
function shuffleSlot(week, dayIndex) {
    const category = SLOT_CATEGORIES[dayIndex];
    // Gather all currently used IDs in the plan, except the one in this slot
    const usedIds = new Set();
    for (let w = 1; w <= 4; w++) {
        for (let d = 0; d < 4; d++) {
            if (w === week && d === dayIndex) continue;
            const id = currentPlan[w]?.[d];
            if (id) usedIds.add(id);
        }
    }

    let recipe = pickUnusedRecipe(category, usedIds);
    if (!recipe) {
        // Fallback: ignore usedIds from week - 2 or week + 2
        recipe = pickRecipeWithMinimalRepeats(category, week, currentPlan);
    }

    if (recipe) {
        currentPlan[week][dayIndex] = recipe.id;
        savePlan();
        renderPlanner();
        renderShoppingList();
        updateStats();
    }
}

// Shuffle entire week
function shuffleWeek(week) {
    const usedIds = new Set();
    
    // Gather used IDs from other weeks to avoid duplicates
    for (let w = 1; w <= 4; w++) {
        if (w === week) continue;
        for (let d = 0; d < 4; d++) {
            const id = currentPlan[w]?.[d];
            if (id) usedIds.add(id);
        }
    }

    for (let d = 0; d < 4; d++) {
        const category = SLOT_CATEGORIES[d];
        let recipe = pickUnusedRecipe(category, usedIds);
        if (!recipe) {
            recipe = pickRecipeWithMinimalRepeats(category, week, currentPlan);
        }
        if (recipe) {
            currentPlan[week][d] = recipe.id;
            usedIds.add(recipe.id);
        }
    }

    savePlan();
    renderPlanner();
    renderShoppingList();
    updateStats();
}

// Open Edit Slot Modal
function openEditSlotModal(week, dayIndex) {
    console.log(`[Edit Slot] Opening modal for Week: ${week}, Day Index: ${dayIndex}`);
    activeEditSlot = { week, dayIndex };
    modalFilterQuery = '';
    modalSearch.value = '';
    document.getElementById('modal-show-all').checked = false;
    
    recipeSelectModal.classList.add('active');
    renderModalRecipeList();
}

// Render Modal Recipe List
function renderModalRecipeList() {
    if (!activeEditSlot) {
        console.warn("[Edit Slot] renderModalRecipeList called without activeEditSlot");
        return;
    }
    
    const { week, dayIndex } = activeEditSlot;
    const category = SLOT_CATEGORIES[dayIndex];
    const showAll = document.getElementById('modal-show-all').checked;
    
    console.log(`[Edit Slot] Rendering recipe list. Category: ${category}, Show All: ${showAll}`);
    
    // Filter matching category or get all
    let list = showAll 
        ? RECIPES.filter(r => r.id !== 'Fresh Egg Pasta Dough Using Food Processor')
        : RECIPES.filter(r => r.categories.includes(category) && r.id !== 'Fresh Egg Pasta Dough Using Food Processor');
    
    // Filter by query
    if (modalFilterQuery.trim() !== '') {
        const q = modalFilterQuery.toLowerCase();
        list = list.filter(r => r.name.toLowerCase().includes(q));
    }
    
    modalRecipeList.innerHTML = '';
    
    // Calculate which IDs are currently in use in the plan
    const inUseMap = {}; // recipeId -> week it is used in
    for (let w = 1; w <= 4; w++) {
        for (let d = 0; d < 4; d++) {
            const id = currentPlan[w]?.[d];
            if (id) inUseMap[id] = w;
        }
    }

    list.forEach(recipe => {
        const isCurrent = currentPlan[week]?.[dayIndex] === recipe.id;
        const usedInWeek = inUseMap[recipe.id];
        
        const itemDiv = document.createElement('div');
        itemDiv.className = `modal-recipe-item ${isCurrent ? 'selected' : ''}`;
        
        let statusTag = '';
        if (usedInWeek) {
            if (usedInWeek === week) {
                statusTag = `<span class="badge" style="background-color: var(--color-primary-glow); color: var(--color-primary);">Current Selection</span>`;
            } else {
                statusTag = `<span class="badge" style="background-color: rgba(244,63,94,0.1); color: var(--color-shrimp);">Used in Week ${usedInWeek}</span>`;
            }
        }
        
        // Show category tags if we are showing all categories
        let categoryTags = '';
        if (showAll) {
            categoryTags = `<div style="display: flex; gap: 4px; margin-top: 4px;">` + 
                recipe.categories.map(c => `<span class="category-tag ${c}" style="font-size: 0.6rem; padding: 1px 6px; text-transform: uppercase;">${c}</span>`).join('') + 
                `</div>`;
        }
        
        itemDiv.innerHTML = `
            <div style="display: flex; flex-direction: column; gap: 2px;">
                <span>${recipe.name}</span>
                ${categoryTags}
            </div>
            ${statusTag}
        `;
        
        itemDiv.onclick = () => {
            console.log(`[Edit Slot] Clicked recipe item in modal list: ${recipe.name} (${recipe.id})`);
            selectRecipeForSlot(recipe.id);
        };
        
        modalRecipeList.appendChild(itemDiv);
    });

    if (list.length === 0) {
        modalRecipeList.innerHTML = '<div style="color: var(--text-muted); text-align: center; padding: 20px;">No matching recipes found</div>';
    }
}

// Select Recipe from Modal
function selectRecipeForSlot(recipeId) {
    console.log(`[Edit Slot] selectRecipeForSlot called with recipeId: ${recipeId}`);
    if (!activeEditSlot) {
        console.warn("[Edit Slot] selectRecipeForSlot called without activeEditSlot");
        return;
    }
    const { week, dayIndex } = activeEditSlot;
    console.log(`[Edit Slot] Assigning recipe to slot. Week: ${week}, Day Index: ${dayIndex}`);
    
    currentPlan[week][dayIndex] = recipeId;
    console.log(`[Edit Slot] Updated Plan Object:`, currentPlan);
    
    savePlan();
    renderPlanner();
    renderShoppingList();
    updateStats();
    
    recipeSelectModal.classList.remove('active');
    activeEditSlot = null;
    console.log(`[Edit Slot] Modal closed. activeEditSlot reset.`);
}

// Open PDF Viewer Modal
function viewRecipePdf(recipeId) {
    const recipe = RECIPES.find(r => r.id === recipeId);
    if (!recipe) return;
    
    pdfModalTitle.textContent = recipe.name;
    // Serve the PDF locally. Because the index.html is run locally via http-server, 
    // we can reference the file inside the recipes folder.
    pdfFrame.src = "recipes/" + encodeURIComponent(recipe.file);
    pdfExternalLink.href = "recipes/" + recipe.file;
    pdfModal.classList.add('active');
}

// Render Recipes Browser Tab
function renderRecipesBrowser(query = '', categoryFilter = 'all') {
    recipesGrid.innerHTML = '';
    
    let list = [...RECIPES];
    
    // Filter out dough/base recipes from main list if we want, or keep them. Let's keep them but categorize nicely.
    
    // Category filter
    if (categoryFilter !== 'all') {
        list = list.filter(r => r.categories.includes(categoryFilter));
    }
    
    // Search query
    if (query.trim() !== '') {
        const q = query.toLowerCase();
        list = list.filter(r => r.name.toLowerCase().includes(q));
    }
    
    list.forEach(recipe => {
        const card = document.createElement('div');
        card.className = 'recipe-card';
        card.onclick = () => viewRecipePdf(recipe.id);
        
        const tags = recipe.categories.map(c => `<span class="category-tag ${c}">${c}</span>`).join(' ');
        
        card.innerHTML = `
            <div class="recipe-card-header">
                <h4>${recipe.name}</h4>
                <div class="recipe-card-tags">${tags}</div>
            </div>
            <div class="recipe-card-footer">
                <span>View PDF Recipe</span>
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>
            </div>
        `;
        
        recipesGrid.appendChild(card);
    });

    if (list.length === 0) {
        recipesGrid.innerHTML = '<div style="grid-column: 1/-1; color: var(--text-muted); text-align: center; padding: 40px;">No recipes match search criteria</div>';
    }
}

// Render Shopping List Tab
function renderShoppingList() {
    shoppingListWeeks.innerHTML = '';
    
    // Load checked items from localStorage to preserve state
    const checkedItems = JSON.parse(localStorage.getItem('shopping_checked_items') || '{}');
    
    for (let w = 1; w <= 4; w++) {
        const weekSection = document.createElement('div');
        weekSection.className = 'shopping-week-section';
        
        // 1. Gather all recipes for the week
        const weekMeals = [];
        for (let d = 0; d < 4; d++) {
            const recipeId = currentPlan[w]?.[d];
            if (recipeId) {
                const recipe = RECIPES.find(r => r.id === recipeId);
                if (recipe) {
                    weekMeals.push({
                        dayIndex: d,
                        dayName: SLOT_DAYS[d],
                        category: SLOT_CATEGORIES[d],
                        recipe: recipe
                    });
                }
            }
        }
        
        if (weekMeals.length === 0) {
            weekSection.innerHTML = `
                <h4>Week ${w}</h4>
                <p style="color: var(--text-muted); font-size: 0.9rem;">No meals planned for this week.</p>
            `;
            shoppingListWeeks.appendChild(weekSection);
            continue;
        }

        let htmlContent = `<h4>Week ${w}</h4>`;

        if (shoppingView === 'combined') {
            // Consolidate ingredients and track source meals
            const consolidated = {};
            
            weekMeals.forEach(mealObj => {
                const recipe = mealObj.recipe;
                const ingredients = recipe.ingredients || [];
                ingredients.forEach(ing => {
                    const dept = ing.dept || 'Other';
                    const name = ing.name.toLowerCase().trim();
                    
                    if (!consolidated[dept]) {
                        consolidated[dept] = {};
                    }
                    if (!consolidated[dept][name]) {
                        consolidated[dept][name] = new Set();
                    }
                    consolidated[dept][name].add(recipe.name);
                });
            });

            // Render HTML grouped by department
            const sortedDepts = Object.keys(consolidated).sort();
            if (sortedDepts.length === 0) {
                htmlContent += `<p style="color: var(--text-muted); font-size: 0.9rem;">No ingredients available for these recipes.</p>`;
            } else {
                sortedDepts.forEach(dept => {
                    htmlContent += `<h5 class="dept-title" style="color: var(--text-secondary); margin-top: 12px; margin-bottom: 6px; font-size: 0.85rem; text-transform: uppercase; letter-spacing: 0.5px;">${dept}</h5>`;
                    htmlContent += `<div class="shopping-list-items" style="margin-left: 10px; margin-bottom: 12px; display: flex; flex-direction: column; gap: 8px;">`;
                    
                    const sortedIngredients = Object.keys(consolidated[dept]).sort();
                    sortedIngredients.forEach(ingName => {
                        const meals = Array.from(consolidated[dept][ingName]).join(', ');
                        const displayIng = ingName.charAt(0).toUpperCase() + ingName.slice(1);
                        
                        const checkboxId = `shop-w${w}-${dept.replace(/\s+/g, '_')}-${ingName.replace(/\s+/g, '_')}`;
                        const isChecked = !!checkedItems[checkboxId];
                        
                        htmlContent += `
                            <label class="shopping-item" style="display: flex; align-items: center; gap: 10px; cursor: pointer;">
                                <input type="checkbox" id="${checkboxId}" 
                                       data-view="combined"
                                       data-week="${w}"
                                       data-dept="${dept}"
                                       data-ingredient="${displayIng}"
                                       data-meals="${meals}"
                                       ${isChecked ? 'checked' : ''} 
                                       onchange="toggleShoppingItem('${checkboxId}')" 
                                       style="appearance: none; width: 18px; height: 18px; border: 1.5px solid var(--border-color); border-radius: 4px; outline: none; cursor: pointer; display: grid; place-content: center; transition: var(--transition-fast);">
                                <span><strong>${displayIng}</strong> <span style="font-size: 0.8rem; color: var(--text-muted);">(${meals})</span></span>
                            </label>
                        `;
                    });
                    
                    htmlContent += `</div>`;
                });
            }
        } else {
            // Render list by meal
            weekMeals.forEach(mealObj => {
                const { dayName, category, recipe } = mealObj;
                const ingredients = recipe.ingredients || [];
                
                // Group ingredients by department for this specific meal
                const mealDepts = {};
                ingredients.forEach(ing => {
                    const dept = ing.dept || 'Other';
                    const name = ing.name.toLowerCase().trim();
                    if (!mealDepts[dept]) {
                        mealDepts[dept] = [];
                    }
                    mealDepts[dept].push(name);
                });
                
                htmlContent += `
                    <div class="shopping-meal-group">
                        <div class="shopping-meal-group-header">
                            <span class="recipe-name" onclick="viewRecipePdf('${recipe.id}')">${recipe.name}</span>
                            <span class="category-tag ${category}" style="font-size: 0.65rem;">${dayName} • ${category}</span>
                        </div>
                `;
                
                const sortedDepts = Object.keys(mealDepts).sort();
                if (sortedDepts.length === 0) {
                    htmlContent += `<p style="color: var(--text-muted); font-size: 0.85rem; margin-left: 8px;">No ingredients listed for this recipe.</p>`;
                } else {
                    sortedDepts.forEach(dept => {
                        htmlContent += `<h6 class="dept-title" style="color: var(--text-secondary); margin-top: 8px; margin-bottom: 4px; font-size: 0.8rem; text-transform: uppercase; letter-spacing: 0.5px;">${dept}</h6>`;
                        htmlContent += `<div class="shopping-list-items" style="margin-left: 10px; margin-bottom: 8px; display: flex; flex-direction: column; gap: 6px;">`;
                        
                        const sortedIngs = mealDepts[dept].sort();
                        sortedIngs.forEach(ingName => {
                            const displayIng = ingName.charAt(0).toUpperCase() + ingName.slice(1);
                            
                            const safeRecipeId = recipe.id.replace(/\s+/g, '_').replace(/['"()]/g, '');
                            const safeDept = dept.replace(/\s+/g, '_');
                            const safeIngName = ingName.replace(/\s+/g, '_');
                            const checkboxId = `shop-w${w}-meal-${safeRecipeId}-${safeDept}-${safeIngName}`;
                            const isChecked = !!checkedItems[checkboxId];
                            
                            htmlContent += `
                                <label class="shopping-item" style="display: flex; align-items: center; gap: 10px; cursor: pointer;">
                                    <input type="checkbox" id="${checkboxId}" 
                                           data-view="per-meal"
                                           data-week="${w}"
                                           data-meal-id="${recipe.id}"
                                           data-meal-name="${recipe.name}"
                                           data-dept="${dept}"
                                           data-ingredient="${displayIng}" 
                                           ${isChecked ? 'checked' : ''} 
                                           onchange="toggleShoppingItem('${checkboxId}')" 
                                           style="appearance: none; width: 18px; height: 18px; border: 1.5px solid var(--border-color); border-radius: 4px; outline: none; cursor: pointer; display: grid; place-content: center; transition: var(--transition-fast);">
                                    <span><strong>${displayIng}</strong></span>
                                </label>
                            `;
                        });
                        htmlContent += `</div>`;
                    });
                }
                
                htmlContent += `</div>`;
            });
        }
        
        weekSection.innerHTML = htmlContent;
        shoppingListWeeks.appendChild(weekSection);
    }
}

// Toggle shopping list item and save to localStorage
window.toggleShoppingItem = function(checkboxId) {
    const checkedItems = JSON.parse(localStorage.getItem('shopping_checked_items') || '{}');
    const cb = document.getElementById(checkboxId);
    if (cb) {
        if (cb.checked) {
            checkedItems[checkboxId] = true;
            cb.nextElementSibling.style.color = 'var(--text-muted)';
            cb.nextElementSibling.style.textDecoration = 'line-through';
        } else {
            delete checkedItems[checkboxId];
            cb.nextElementSibling.style.color = 'var(--text-primary)';
            cb.nextElementSibling.style.textDecoration = 'none';
        }
        localStorage.setItem('shopping_checked_items', JSON.stringify(checkedItems));
    }
};

// Calculate Plan Health Stats
function updateStats() {
    // 1. Calculate duplicates
    const allRecipes = [];
    const weekLists = { 1: [], 2: [], 3: [], 4: [] };
    
    for (let w = 1; w <= 4; w++) {
        for (let d = 0; d < 4; d++) {
            const id = currentPlan[w]?.[d];
            if (id) {
                allRecipes.push(id);
                weekLists[w].push(id);
            }
        }
    }
    
    // Find repeats within 2 weeks.
    // For week W, we check if any recipes overlap with W+1 or W+2.
    let repeatCount = 0;
    
    for (let w = 1; w <= 4; w++) {
        const currentList = weekLists[w];
        const nextList = weekLists[w + 1] || [];
        const nextNextList = weekLists[w + 2] || [];
        const forbidden = [...nextList, ...nextNextList];
        
        currentList.forEach(id => {
            if (forbidden.includes(id)) {
                repeatCount++;
            }
        });
    }

    statRepeats.textContent = repeatCount;
    if (repeatCount === 0) {
        statRepeats.className = 'value green';
    } else {
        statRepeats.className = 'value';
        statRepeats.style.color = 'var(--color-shrimp)';
    }

    // 2. Calculate Balance Health
    // We check if each week has exactly 1 chicken, 1 pasta, 1 shrimp, and 1 vegetarian meal.
    let balancePerfect = true;
    
    for (let w = 1; w <= 4; w++) {
        const weekCats = { chicken: 0, pasta: 0, shrimp: 0, vegetarian: 0 };
        for (let d = 0; d < 4; d++) {
            const id = currentPlan[w]?.[d];
            if (id) {
                const recipe = RECIPES.find(r => r.id === id);
                if (recipe) {
                    SLOT_CATEGORIES.forEach(cat => {
                        if (recipe.categories.includes(cat)) {
                            // If a recipe spans multiple categories, we check if it fills this slot's category
                            if (SLOT_CATEGORIES[d] === cat) {
                                weekCats[cat]++;
                            }
                        }
                    });
                }
            }
        }
        
        // Check if we have exactly 1 for each category in the slots
        if (weekCats.chicken !== 1 || weekCats.pasta !== 1 || weekCats.shrimp !== 1 || weekCats.vegetarian !== 1) {
            balancePerfect = false;
        }
    }

    if (balancePerfect) {
        statBalance.textContent = 'Perfect';
        statBalance.className = 'value green';
    } else {
        statBalance.textContent = 'Imbalanced';
        statBalance.className = 'value';
        statBalance.style.color = 'var(--color-chicken)';
    }
}
