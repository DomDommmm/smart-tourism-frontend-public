import os

def process_file(filepath):
    with open(filepath, 'r') as f:
        content = f.read()

    new_content = content
    
    # Remove simple "import React from 'react';"
    new_content = new_content.replace("import React from 'react';\n", "")
    new_content = new_content.replace("import React from 'react'\n", "")
    
    # Replace "import React, { ... } from 'react';" with "import { ... } from 'react';"
    new_content = new_content.replace("import React, {", "import {")
    
    if new_content != content:
        with open(filepath, 'w') as f:
            f.write(new_content)
        print(f"Fixed {filepath}")

for root, _, files in os.walk('src'):
    for file in files:
        if file.endswith('.jsx') or file.endswith('.js'):
            process_file(os.path.join(root, file))
