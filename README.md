# WordPress MCP Server - הוראות התקנה

## שלב 1: הכנה

1. **צור folder חדש** על המחשב שלך:
   ```bash
   mkdir wordpress-mcp
   cd wordpress-mcp
   ```

2. **העתק את שני הקבצים שלי:**
   - `package.json` - קובץ התלויות
   - `server.js` - ה MCP Server

3. **התקן את Node.js dependencies:**
   ```bash
   npm install
   ```

---

## שלב 2: הוסף סיסמה

אתו **לא צריכה** להזין את הסיסמה בקוד! אנחנו משתמשים ב **environment variable** לאבטחה.

### Windows (PowerShell):
```powershell
$env:WP_PASSWORD = "הסיסמה_שלך_כאן"
npm start
```

### Mac / Linux (Terminal):
```bash
export WP_PASSWORD="הסיסמה_שלך_כאן"
npm start
```

---

## שלב 3: התחבר קלוד ב Claude.ai

1. לך ל **Settings → Customize → Connected apps**
2. לחץ **Add custom connector**
3. בחר **Remote MCP server URL** 
4. הוסף:
   - **Name:** `WordPress`
   - **Remote MCP server URL:** `http://localhost:3000` (או כל port שהוא משתמש)

---

## שלב 4: בדוק את החיבור

בקלוד שאל:
```
בדוק לי את החיבור לוורדפרס
```

אם הכל בסדר, תקבל:
```
✅ Connected successfully!
User: savranskyj@gmail.com
Role: administrator
```

---

## כלים זמינים

אחרי ההתחברות, אתו יכולה:

### 📝 עמודים
- `get_posts` - קרוא את כל העמודים
- `get_post` - קרוא עמוד ספציפי
- `create_post` - ייצור עמוד חדש
- `update_post` - עדכון עמוד
- `delete_post` - מחיקת עמוד

### 📄 דפים
- `get_pages` - קרוא את כל הדפים

### 👤 משתמשים
- `get_users` - קרוא את כל המשתמשים

---

## טיפ

**כדי שהשרת רץ כל הזמן:** השתמשי ב **PM2** או **forever**:
```bash
npm install -g pm2
pm2 start server.js --name wordpress-mcp
pm2 startup
pm2 save
```

---

## בעיות?

אם יש בעיה:
1. וודא ש REST API עובד: `https://havaya-gems.com/wp-json/`
2. בדוק ש הסיסמה נכונה
3. וודא ש Node.js גרסה 18+ מותקן: `node --version`

---

**הכל מוכן!** אתו יכולה עכשיו להשתמש בקלוד לניהול וורדפרס שלך מישירות! 🚀