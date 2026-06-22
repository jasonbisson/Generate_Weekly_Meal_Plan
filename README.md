# Gourmet Meal Planner

A elegant, locally-hosted web application for organizing, scheduling, and generating weekly shopping lists from your collection of recipe PDFs. 

The application is fully client-side and runs locally on your machine with no external database dependencies.

## 🌟 Features

* **4-Week Balanced Meal Grid**: Automatically compiles a monthly calendar consisting of exactly 1 Chicken, 1 Pasta, 1 Shrimp, and 1 Vegetarian recipe per week.
* **Smart Rotation Engine**: Guarantees zero recipe repeats for at least two consecutive weeks.
* **Manual Override Capability**: Switch any meal slot with any recipe in the database, with a real-time sidebar balance indicator.
* **Department-Grouped Shopping List**: Consolidates ingredients across all scheduled meals, merges duplicates, lists source meals, and organizes items by grocery department (Produce, Pantry, Dairy & Cheese, Meat & Seafood).
* **Text Export & Download**: Export your shopping checklist to your clipboard with a single click, or download it as a `shopping_list.txt` file to paste into an email or messaging app.
* **Interactive PDF Viewer**: Click on any recipe in the browser or planner to open its original PDF instruction page in an interactive modal.
* **Local Storage Sync**: Automatically saves your active plan, checked shopping lists, and custom shopping notes in your browser.

---

## 🚀 How to Run Locally

1. Open your terminal and navigate to this directory:
   ```bash
   cd Generate_Weekly_Meal_Plan
   ```
2. Start a local HTTP server:
   ```bash
   python3 -m http.server 8000
   ```
3. Open your browser and navigate to:
   **[http://localhost:8000](http://localhost:8000)**

---

## 🔄 How to Add New Recipes

Whenever you acquire new recipe PDFs:
1. Save the `.pdf` file directly into the `recipes/` directory.
2. Run the interactive sync script in your terminal:
   ```bash
   python3 update_recipes.py
   ```
3. The script will automatically detect the new file, suggest matching categories based on the filename, and guide you through confirming categories and adding ingredients.
4. Refresh your browser at `http://localhost:8000` to see the new recipe added!

---

## 📂 Directory Structure

* `index.html` — Application structure and modal interface templates.
* `style.css` — Modern dark-mode styling and layout responsive styling.
* `app.js` — Core application logic, scheduler rules, local storage managers, and export triggers.
* `recipes.js` — Pre-compiled database listing recipe details, category mapping, and ingredient arrays.
* `update_recipes.py` — Database sync script.
* `recipes/` — Directory containing original recipe PDF documents.
