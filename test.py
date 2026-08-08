```python
from flask import Flask, render_template

app = Flask(__name__)

@app.route('/')
def index():
    return render_template('index.html', header='Hello World')

if __name__ == '__main__':
    app.run(debug=True)
```

```html
<!-- templates/index.html -->
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Document</title>
</head>
<body>
    <h1>{{ header }}</h1>
</body>
</html>
```

To run the app, create a new directory for your project, navigate into it, and run the following commands:

```bash
mkdir my_app
cd my_app
mkdir templates
touch app.py
touch templates/index.html
```

Then, replace the contents of `app.py` and `templates/index.html` with the code above. Finally, run the app with the following command:

```bash
python app.py
```

Open your web browser and navigate to `http://127.0.0.1:5000/` to see the "Hello World" header.