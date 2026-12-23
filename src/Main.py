import Backend.ImageGenerator as ImageGenerator
import Backend.Comparator as Comparator
import Backend.ImageSearcher as ImageSearcher
import numpy as np
import matplotlib.pyplot as plt

from Backend.Cities import CITIES

city = CITIES["Ottawa"] # Change this line to the city to be analysed
#cities is a dictionary with key of city and value of another dictionary(nested dict).

cityName = city["city"]

# Change Year1, Year2, spring/summer/autumn/winter for 2 different years in the same season
imgsearcher = ImageSearcher.ImageSearcher("2000", "2020", "spring", city) 
print("Calculating NDVI change...")
oldImgs, newImgs = imgsearcher.getProcessedImgs()
comparator = Comparator.Comparator(oldImgs, newImgs)

ndvi, ndvi1, ndvi2, percentChange = comparator.getNDVI()
print(f"{percentChange}")

# display and save the NDVI image
plt.close("all")

oldYear, newYear, season = imgsearcher.getDate()
valid = np.isfinite(ndvi)
limit = np.nanpercentile(np.abs(ndvi[valid]), 98)

plt.figure(figsize=(10, 8))

img = plt.imshow(
    np.ma.masked_invalid(ndvi),
    cmap="RdYlGn",
    vmin=-limit,
    vmax=limit
)

plt.colorbar(img)
plt.title(f"{cityName} NDVI Change - {oldYear} to {newYear}")
plt.axis("off")
plt.tight_layout()
plt.savefig(f"{cityName}_ndvi.png", dpi=150)
print(f"Saved {cityName}_ndvi.png. Close the map window to finish.")
plt.show()
