# GreenCheck
Check how green your neighborhood is by inputting coordinates of the desired area and it will generate an image of the area with the specifed years and season.

![NDVI Map](Screenshots/Vancouver_ndvi.png)

# How It Works
- Uses 5 satellite images with the least cloud coverage taken within the same season of both years, 
  makes 4 composite 2d arrays with 2 median red pixel values and 2 median near infrared values from both years
- Uses NDVI index to measure the change between the images from both years
- Calculates percent change of NDVI values from both years.


# Libraries
- Numpy
- Matlab
- Rasterio
- Shapely
- Microsoft Planetary Computer

