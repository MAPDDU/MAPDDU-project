import os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
import csv
import json

places = []

with open("Untitled form.csv", mode="r", encoding="utf-8") as csv_file:
    reader = csv.DictReader(csv_file)
    for index, row in enumerate(reader, start=1):
        # Clean up extra whitespace from column headers and values
        clean_row = {k.strip(): v.strip() for k, v in row.items() if k}
        clean_row["id"] = index
        places.append(clean_row)

with open("places.json", mode="w", encoding="utf-8") as json_file:
    json.dump(places, json_file, indent=2, ensure_ascii=False)

print(f"Successfully saved {len(places)} places to places.json!")
