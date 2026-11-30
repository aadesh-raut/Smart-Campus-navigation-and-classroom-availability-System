import glob
import re
import os

for filepath in glob.glob('tests/test_*.py'):
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()

    # Find the overrides
    override_matches = re.findall(r'^app\.dependency_overrides\[.*?\]\s*=\s*.*$', content, flags=re.MULTILINE)
    if not override_matches:
        continue
    
    # Remove from module scope
    new_content = content
    for match in override_matches:
        new_content = new_content.replace(match + '\n', '')
        new_content = new_content.replace(match, '')

    # Find setup_db
    setup_db_match = re.search(r'(@pytest\.fixture(?:\(scope=["\']module["\']\))?)\s*\ndef setup_db\(\):', new_content)
    if setup_db_match:
        # replace with autouse=True
        old_decorator = setup_db_match.group(1)
        new_decorator = '@pytest.fixture(scope="module", autouse=True)'
        new_content = new_content.replace(setup_db_match.group(0), new_decorator + '\ndef setup_db():')
        
        # Insert overrides at the beginning of setup_db
        overrides_str = '\n    '.join(override_matches)
        
        # Replace def setup_db(): with def setup_db():\n    overrides
        new_content = new_content.replace('def setup_db():', f'def setup_db():\n    {overrides_str}')
        
        # In teardown, add app.dependency_overrides.clear()
        if 'yield\n' in new_content:
            new_content = new_content.replace('yield\n', 'yield\n    app.dependency_overrides.clear()\n')
        elif 'yield db\n' in new_content:
            new_content = new_content.replace('yield db\n', 'yield db\n    app.dependency_overrides.clear()\n')
        elif 'yield\r\n' in new_content:
            new_content = new_content.replace('yield\r\n', 'yield\r\n    app.dependency_overrides.clear()\r\n')
        elif 'yield db\r\n' in new_content:
            new_content = new_content.replace('yield db\r\n', 'yield db\r\n    app.dependency_overrides.clear()\r\n')

        # Also remove any specific `setup_db` requests from test parameters if we want, but pytest doesn't mind if a fixture is requested while being autouse.
    
    with open(filepath, 'w', encoding='utf-8') as f:
        f.write(new_content)
    print(f"Fixed {filepath}")
