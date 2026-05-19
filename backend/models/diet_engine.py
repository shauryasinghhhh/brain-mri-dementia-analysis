"""
AI-based diet recommendation engine for vascular dementia patients.
Rule-based system using brain-health nutritional science.
"""
from datetime import datetime

VEG_MEALS = {
    "breakfast": [
        {"name": "Oatmeal with Blueberries & Walnuts", "calories": 320, "nutrients": "Omega-3, Antioxidants, Fiber", "reason": "Blueberries improve memory; walnuts provide omega-3 for vascular health."},
        {"name": "Greek Yogurt with Flaxseeds & Mixed Berries", "calories": 280, "nutrients": "Probiotics, Omega-3, Vitamin C", "reason": "Probiotics reduce neuroinflammation; flaxseeds support blood flow."},
        {"name": "Whole Grain Toast with Avocado & Tomato", "calories": 300, "nutrients": "Healthy Fats, Potassium, Lycopene", "reason": "Avocado improves cerebral blood flow; lycopene protects brain cells."},
        {"name": "Spinach Egg White Omelette", "calories": 260, "nutrients": "Protein, Folate, B-vitamins", "reason": "Folate lowers homocysteine linked to vascular damage."},
        {"name": "Quinoa Porridge with Almonds & Banana", "calories": 340, "nutrients": "Complete Protein, Magnesium, Potassium", "reason": "Quinoa provides all essential amino acids for brain neurotransmitters."},
        {"name": "Smoothie Bowl: Spinach, Banana & Chia Seeds", "calories": 290, "nutrients": "Iron, Omega-3, Antioxidants", "reason": "Chia seeds reduce blood pressure and support brain cell membranes."},
        {"name": "Whole Grain Upma with Vegetables", "calories": 270, "nutrients": "B-vitamins, Fiber, Iron", "reason": "B-vitamins are essential for myelin sheath maintenance in neurons."},
    ],
    "lunch": [
        {"name": "Lentil Dal with Brown Rice & Steamed Broccoli", "calories": 420, "nutrients": "Protein, Folate, Vitamin K", "reason": "Lentils provide folate; broccoli has sulforaphane that protects neurons."},
        {"name": "Chickpea Salad with Olive Oil Dressing", "calories": 380, "nutrients": "Protein, Fiber, Polyphenols", "reason": "Olive oil polyphenols reduce arterial stiffness improving brain blood flow."},
        {"name": "Vegetable Minestrone Soup with Whole Grain Bread", "calories": 350, "nutrients": "Fiber, Vitamins, Antioxidants", "reason": "Tomato-based soups provide lycopene; legumes support vascular health."},
        {"name": "Palak Paneer (low-fat) with Multigrain Roti", "calories": 400, "nutrients": "Iron, Calcium, Protein", "reason": "Spinach iron prevents cognitive decline linked to anemia."},
        {"name": "Tofu Stir-fry with Brown Rice & Kale", "calories": 390, "nutrients": "Phytoestrogens, Vitamin K, Iron", "reason": "Tofu isoflavones have neuroprotective effects on vascular brain disease."},
        {"name": "Rajma (Kidney Beans) with Quinoa", "calories": 430, "nutrients": "Protein, Fiber, Iron", "reason": "Kidney beans are rich in folate and reduce systemic inflammation."},
        {"name": "Mixed Vegetable Curry with Cauliflower Rice", "calories": 310, "nutrients": "Curcumin, Fiber, Antioxidants", "reason": "Turmeric curcumin crosses blood-brain barrier and reduces amyloid buildup."},
    ],
    "dinner": [
        {"name": "Mushroom & Spinach Whole Grain Pasta", "calories": 380, "nutrients": "B-vitamins, Iron, Protein", "reason": "Mushrooms contain ergothioneine, a rare antioxidant that protects brain tissue."},
        {"name": "Vegetable Lentil Soup with Seeds", "calories": 320, "nutrients": "Protein, Fiber, Magnesium", "reason": "Light dinner reduces metabolic stress; lentils maintain overnight brain fuel."},
        {"name": "Baked Sweet Potato with Sautéed Greens", "calories": 290, "nutrients": "Beta-carotene, Vitamin E, Iron", "reason": "Sweet potato reduces oxidative stress in cerebrovascular tissue."},
        {"name": "Moong Dal Khichdi with Ghee (small qty)", "calories": 350, "nutrients": "Easy Protein, Fiber, Zinc", "reason": "Easily digestible, minimizes nighttime metabolic burden on the brain."},
        {"name": "Grilled Tofu with Roasted Vegetables", "calories": 310, "nutrients": "Complete Protein, Vitamin C, Lycopene", "reason": "Roasted peppers and tomatoes provide antioxidants for endothelial protection."},
        {"name": "Black Bean Tacos in Corn Tortillas", "calories": 360, "nutrients": "Protein, Fiber, Anthocyanins", "reason": "Black beans contain anthocyanins that improve cerebral circulation."},
        {"name": "Vegetable Khichdi with Turmeric & Ginger", "calories": 300, "nutrients": "Anti-inflammatory, Digestive, B-vitamins", "reason": "Ginger reduces platelet aggregation, lowering vascular clot risk."},
    ],
}

NONVEG_MEALS = {
    "breakfast": [
        {"name": "Scrambled Eggs with Smoked Salmon on Rye", "calories": 340, "nutrients": "Omega-3, Protein, B12", "reason": "Salmon is the best source of DHA omega-3 critical for brain membrane integrity."},
        {"name": "Greek Yogurt with Walnuts & Honey", "calories": 280, "nutrients": "Probiotics, Omega-3, Antioxidants", "reason": "Walnuts structurally resemble the brain and uniquely support cognitive function."},
        {"name": "Boiled Eggs & Avocado Toast (Whole Grain)", "calories": 320, "nutrients": "Choline, Healthy Fats, Protein", "reason": "Egg choline is a precursor to acetylcholine, the memory neurotransmitter."},
        {"name": "Chicken Oats Porridge with Almonds", "calories": 350, "nutrients": "Protein, Fiber, Magnesium", "reason": "High protein breakfast maintains stable blood glucose, preventing brain fog."},
        {"name": "Tuna Salad on Whole Grain Toast", "calories": 310, "nutrients": "Omega-3, Selenium, Protein", "reason": "Selenium in tuna activates antioxidant enzymes protecting vascular neurons."},
        {"name": "Spinach Mushroom Turkey Omelette", "calories": 330, "nutrients": "B-vitamins, Iron, Protein", "reason": "Turkey tryptophan supports serotonin synthesis, improving mood and cognition."},
        {"name": "Smoked Mackerel with Cucumber & Rye Crackers", "calories": 290, "nutrients": "Omega-3, Vitamin D, Protein", "reason": "Mackerel has highest EPA+DHA ratio of any fish, critical for vascular brain health."},
    ],
    "lunch": [
        {"name": "Grilled Salmon with Broccoli & Quinoa", "calories": 450, "nutrients": "Omega-3, Vitamin K, Complete Protein", "reason": "The optimal combination for brain health — omega-3, sulforaphane, and all amino acids."},
        {"name": "Chicken Stir-fry with Brown Rice", "calories": 420, "nutrients": "Protein, B-vitamins, Fiber", "reason": "Lean chicken provides tyrosine for dopamine synthesis, improving executive function."},
        {"name": "Grilled Fish Tacos with Cabbage Slaw", "calories": 390, "nutrients": "Omega-3, Probiotics, Fiber", "reason": "Fermented cabbage provides gut probiotics linked to reduced neuroinflammation."},
        {"name": "Turkey Vegetable Soup with Whole Grain Bread", "calories": 360, "nutrients": "Protein, Zinc, Vitamin A", "reason": "Zinc in turkey supports hippocampal neurogenesis and memory consolidation."},
        {"name": "Sardine & Salad Niçoise", "calories": 380, "nutrients": "Omega-3, Iron, Vitamin C", "reason": "Sardines are brain superfoods — high omega-3, vitamin B12, and anti-inflammatory."},
        {"name": "Chicken Tikka with Dal & Brown Rice", "calories": 440, "nutrients": "Protein, Folate, Fiber", "reason": "High protein lunch prevents afternoon cognitive decline common in dementia."},
        {"name": "Prawn & Avocado Salad with Olive Oil", "calories": 350, "nutrients": "Omega-3, Healthy Fats, Protein", "reason": "Prawns provide astaxanthin, a carotenoid that crosses blood-brain barrier."},
    ],
    "dinner": [
        {"name": "Baked Salmon with Asparagus & Sweet Potato", "calories": 400, "nutrients": "Omega-3, Folate, Beta-carotene", "reason": "Asparagus folate and salmon omega-3 together reduce vascular dementia risk markers."},
        {"name": "Chicken Vegetable Curry with Turmeric", "calories": 370, "nutrients": "Curcumin, Protein, Antioxidants", "reason": "Turmeric curcumin with black pepper absorption is maximized — reduces brain plaques."},
        {"name": "Steamed Fish with Ginger & Garlic Vegetables", "calories": 320, "nutrients": "Omega-3, Allicin, Anti-inflammatory", "reason": "Garlic allicin reduces arterial plaque, improving cerebrovascular circulation."},
        {"name": "Egg Fried Brown Rice with Mixed Vegetables", "calories": 350, "nutrients": "Choline, Fiber, B-vitamins", "reason": "Egg choline supports phosphatidylcholine production for cell membrane health."},
        {"name": "Grilled Chicken with Mediterranean Vegetables", "calories": 380, "nutrients": "Protein, Lycopene, Polyphenols", "reason": "Mediterranean diet adherence is the strongest dietary predictor of reduced dementia."},
        {"name": "Lemon Herb Baked Cod with Spinach", "calories": 290, "nutrients": "Omega-3, Iron, Vitamin C", "reason": "Cod omega-3 combined with spinach iron optimizes oxygen delivery to brain tissue."},
        {"name": "Miso Soup with Tofu, Egg & Seaweed", "calories": 300, "nutrients": "Probiotics, Iodine, Protein", "reason": "Seaweed iodine supports thyroid function, deficiency of which accelerates dementia."},
    ],
}

ALLERGY_TAGS = {
    "nuts":    ["walnut", "almond", "nut"],
    "dairy":   ["yogurt", "paneer", "ghee", "cheese"],
    "gluten":  ["rye", "whole grain bread", "pasta", "toast", "roti", "upma", "cracker"],
    "eggs":    ["egg", "omelette"],
    "seafood": ["salmon", "tuna", "sardine", "mackerel", "prawn", "fish", "cod"],
}

DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]


def _filter_meals(meal_list: list, allergies: list[str]) -> list:
    if not allergies:
        return meal_list
    filtered = []
    for meal in meal_list:
        lower = meal["name"].lower()
        blocked = False
        for allergy in allergies:
            tags = ALLERGY_TAGS.get(allergy.lower(), [allergy.lower()])
            if any(t in lower for t in tags):
                blocked = True
                break
        if not blocked:
            filtered.append(meal)
    return filtered if filtered else meal_list  # fall back if all filtered out


def generate_weekly_plan(diet_preference: str, allergies: list[str], severity: str, age: int, weight: float) -> list[dict]:
    pool = VEG_MEALS if diet_preference.lower() == "veg" else NONVEG_MEALS

    breakfasts = _filter_meals(pool["breakfast"], allergies)
    lunches    = _filter_meals(pool["lunch"],     allergies)
    dinners    = _filter_meals(pool["dinner"],    allergies)

    plan = []
    for i, day in enumerate(DAYS):
        plan.append({
            "day":       day,
            "breakfast": breakfasts[i % len(breakfasts)],
            "lunch":     lunches[i % len(lunches)],
            "dinner":    dinners[i % len(dinners)],
            "total_calories": (
                breakfasts[i % len(breakfasts)]["calories"] +
                lunches[i % len(lunches)]["calories"] +
                dinners[i % len(dinners)]["calories"]
            ),
        })

    return plan
