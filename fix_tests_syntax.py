import glob
import re
import os

for filepath in glob.glob('tests/test_*.py'):
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()

    # We need to find the `override_get_db` function and fix it.
    # It currently looks like:
    #     try:
    #         db = TestingSessionLocal()
    #         yield db
    #     app.dependency_overrides.clear()
    #     finally:
    #         db.close()
    
    # Or:
    #         yield db
    #     app.dependency_overrides.clear()
    #     finally:

    # Let's just fix the broken ones.
    content = content.replace("    app.dependency_overrides.clear()\n    finally:", "    finally:")
    content = content.replace("    app.dependency_overrides.clear()\r\n    finally:", "    finally:")

    # Now let's correctly inject app.dependency_overrides.clear() into setup_db's teardown.
    # The setup_db usually ends with:
    #     yield
    #     Base.metadata.drop_all(bind=engine)
    # OR
    #     yield db
    #     Base.metadata.drop_all(bind=engine)

    # We can just look for Base.metadata.drop_all(bind=engine) and insert app.dependency_overrides.clear() after it.
    
    if "app.dependency_overrides.clear()" not in content:
        content = content.replace("Base.metadata.drop_all(bind=engine)", "Base.metadata.drop_all(bind=engine)\n    app.dependency_overrides.clear()")

    with open(filepath, 'w', encoding='utf-8') as f:
        f.write(content)
    print(f"Fixed {filepath}")
