import os
import json
import re

RECIPES_FILE = 'recipes.js'
DIRECTORY = 'recipes'

def load_existing_recipes():
    if not os.path.exists(RECIPES_FILE):
        return []
    with open(RECIPES_FILE, 'r') as f:
        content = f.read()
    # Find the JSON array inside the JS file
    match = re.search(r'const RECIPES = (\[.*\]);', content, re.DOTALL)
    if not match:
        return []
    try:
        return json.loads(match.group(1))
    except Exception as e:
        print(f"Error parsing recipes.js: {e}")
        return []

def save_recipes(recipes):
    js_content = f"const RECIPES = {json.dumps(recipes, indent=2)};\n\nif (typeof module !== 'undefined') module.exports = RECIPES;"
    with open(RECIPES_FILE, 'w') as f:
        f.write(js_content)

def guess_categories(filename):
    lower_name = filename.lower()
    cats = []
    if 'chicken' in lower_name: cats.append('chicken')
    if 'shrimp' in lower_name: cats.append('shrimp')
    if 'pasta' in lower_name or 'penne' in lower_name or 'ziti' in lower_name or 'cavatelli' in lower_name or 'orzo' in lower_name: 
        cats.append('pasta')
    if 'vegetarian' in lower_name or 'chickpea' in lower_name or 'lentil' in lower_name or 'spinach' in lower_name: 
        cats.append('vegetarian')
    if 'flounder' in lower_name or 'fish' in lower_name or 'clam' in lower_name:
        cats.append('seafood')
    if 'sausage' in lower_name:
        cats.append('sausage')
    if 'turkey' in lower_name:
        cats.append('turkey')
    return cats

def main():
    print("=========================================")
    print("Meal Planner - Recipe Database Sync Tool")
    print("=========================================\n")
    
    existing = load_existing_recipes()
    existing_map = {r['id']: r for r in existing}
    
    # Scan directory for PDFs
    pdf_files = [f for f in os.listdir(DIRECTORY) if f.endswith('.pdf')]
    pdf_ids = {f[:-4]: f for f in pdf_files}
    
    new_recipes = []
    updated = False
    
    # 1. Check for removed recipes
    ids_to_remove = []
    for rid in existing_map:
        if rid not in pdf_ids:
            remove = input(f"❓ Recipe file '{existing_map[rid]['file']}' is missing. Remove from database? (y/N): ").lower().strip() == 'y'
            if remove:
                ids_to_remove.append(rid)
                updated = True
                
    for rid in ids_to_remove:
        del existing_map[rid]
        
    # 2. Check for new recipes
    for rid, filename in pdf_ids.items():
        if rid in existing_map:
            new_recipes.append(existing_map[rid])
            continue
            
        print(f"✨ Found new recipe file: '{filename}'")
        display_name = rid.replace('_', "'").strip()
        
        # Guessed categories
        guessed_cats = guess_categories(filename)
        print(f"  Suggested categories: {guessed_cats}")
        
        use_guessed = input("  Use suggested categories? (Y/n): ").strip().lower() != 'n'
        if use_guessed:
            categories = guessed_cats
        else:
            cat_input = input("  Enter comma-separated categories (chicken, pasta, shrimp, vegetarian, seafood, sausage, turkey): ")
            categories = [c.strip().lower() for c in cat_input.split(',') if c.strip()]
            
        # Add ingredients interactively (optional)
        ingredients = []
        print("  Enter ingredients (leave name blank when finished):")
        while True:
            ing_name = input("    Ingredient Name: ").strip()
            if not ing_name:
                break
            dept = input("    Department (Produce, Meat & Seafood, Dairy & Cheese, Pantry, Other): ").strip()
            if not dept:
                dept = "Other"
            ingredients.append({"name": ing_name, "dept": dept})
            
        new_recipes.append({
            "id": rid,
            "name": display_name,
            "file": filename,
            "categories": categories,
            "ingredients": ingredients
        })
        updated = True
        print(f"✅ Added '{display_name}' to the database.\n")
        
    if updated:
        # Keep original sorting
        new_recipes.sort(key=lambda x: x['name'])
        save_recipes(new_recipes)
        print("🎉 Database updated successfully inside recipes.js!")
    else:
        print("👍 Database is already up to date. No changes needed.")

if __name__ == '__main__':
    main()
