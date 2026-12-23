# GreenCheck
Check how green your neighborhood is by inputting coordinates of the desired area and it will generate an image of the area with the specifed years and season.

<p align="center">
  <img src="Screenshots/Vancouver_ndvi.png" width="48%">
  <img src="Screenshots/Seattle_ndvi.png" width="48%">
</p>

# How It Works
- Uses 5 satellite images with the least cloud coverage taken within the same season of both years, 
  makes 4 composite 2d arrays with 2 median red pixel values and 2 median near infrared values from both years
- Uses NDVI index to measure the change between the images from both years
- Calculates percent change of NDVI values from both years.


# Libraries 
!!(These need to be downloaded for this to work)!!
- Numpy
- Matlab
- Rasterio
- Shapely
- Microsoft Planetary Computer

# Future Improvements:
- Adjust ImageSearcher to use existing number of images that it could find if there was less than 5 images found within that year and warn user that it might not be as accurate
- Add more masking such as snow, cloud shadows to increase its accuracy since these factors can also affect red/near infrared light reflections.

