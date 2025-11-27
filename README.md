# LearnAway - Rural Education Platform

<div align="center">

![LearnAway Logo](https://img.shields.io/badge/LearnAway-Education%20Platform-10b981?style=for-the-badge&logo=academic-cap)

**Empowering Rural Education Across Africa**

[![React](https://img.shields.io/badge/React-18.2.0-61DAFB?style=flat&logo=react)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.2.2-3178C6?style=flat&logo=typescript)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-5.0.0-646CFF?style=flat&logo=vite)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.3.5-38B2AC?style=flat&logo=tailwind-css)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Supabase-Backend-3ECF8E?style=flat&logo=supabase)](https://supabase.com/)

</div>

---

## 📋 Table of Contents

- [About](#about)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Database Schema](#database-schema)
- [User Roles](#user-roles)
- [Environment Setup](#environment-setup)
- [Development](#development)
- [Build & Deployment](#build--deployment)
- [Contributing](#contributing)
- [License](#license)

---

## 🌍 About

**LearnAway** is an innovative offline-first learning management system designed specifically for rural African communities. The platform addresses the digital divide by providing quality education that works seamlessly even with limited or no internet connectivity.

### Mission
To bridge the educational gap in rural African communities by delivering world-class learning content that is accessible, culturally relevant, and works offline.

### Target Audience
- **Students** in rural areas with limited internet access
- **Teachers** managing virtual classrooms and creating content
- **Administrators** overseeing educational institutions

---

## ✨ Features

### 🎓 For Students
- **Browse Courses**: Explore curriculum-aligned courses across multiple subjects
- **Interactive Learning**: Engage with multimedia content (videos, documents, quizzes)
- **Offline-First**: Download courses and learn without internet connectivity
- **Progress Tracking**: Monitor learning progress with detailed analytics
- **Take Quizzes**: Test knowledge with interactive assessments
- **Earn Certificates**: Receive certificates upon course completion
- **My Learning Dashboard**: View enrolled courses and upcoming lessons

### 👨‍🏫 For Teachers
- **Course Management**: Create, edit, and publish courses with lessons
- **Content Creation**: Add rich multimedia content (text, video, audio, documents)
- **Quiz Builder**: Design quizzes with multiple question types
- **Student Analytics**: Monitor student progress and performance
- **Subject Assignment**: Manage assigned subjects from administrators
- **Profile Management**: Update professional information and settings

### 👨‍💼 For Administrators
- **User Management**: Create and manage teacher and student accounts
- **Teacher Assignment**: Assign teachers to specific subjects
- **Subject Management**: Add and organize curriculum subjects
- **Platform Analytics**: View system-wide statistics and insights
- **Content Oversight**: Monitor and manage published content

### 🌟 Core Capabilities
- **Multi-language Support**: English and French (with expansion to local languages)
- **Responsive Design**: Works seamlessly on desktop, tablet, and mobile devices
- **Real-time Notifications**: Stay updated with platform activities
- **Data Synchronization**: Automatic sync when connection is available
- **Secure Authentication**: Role-based access control with Supabase Auth

---

## 🛠️ Tech Stack

### Frontend
- **React 18.2.0** - UI framework
- **TypeScript 5.2.2** - Type-safe JavaScript
- **Vite 5.0.0** - Fast build tool and dev server
- **React Router DOM 6.20.1** - Client-side routing
- **Tailwind CSS 3.3.5** - Utility-first CSS framework
- **Radix UI** - Accessible component primitives

### Backend & Database
- **Supabase** - Backend-as-a-Service
  - PostgreSQL database
  - Authentication & authorization
  - Row Level Security (RLS)
  - Real-time subscriptions

### UI Components & Icons
- **Lucide React** - Modern icon library
- **Heroicons** - Beautiful hand-crafted SVG icons
- **Recharts** - Charting library for analytics
- **html2canvas** - Generate certificates and screenshots

### Additional Libraries
- **react-hot-toast** - Elegant notifications
- **clsx & tailwind-merge** - Conditional styling utilities
- **class-variance-authority** - Component variants

---

## 📁 Project Structure

```
LearnAway/
├── database/
│   └── schema.sql                 # Complete database schema
├── src/
│   ├── components/
│   │   ├── layout/
│   │   │   ├── DashboardLayout.tsx    # Admin/Teacher dashboard wrapper
│   │   │   └── PortalLayout.tsx       # Student portal wrapper
│   │   └── ui/
│   │       ├── button.tsx             # Reusable button component
│   │       └── card.tsx               # Card component
│   ├── contexts/
│   │   └── AuthContext.tsx            # Authentication state management
│   ├── lib/
│   │   ├── navigation.ts              # Admin/Teacher navigation config
│   │   ├── studentNavigation.ts       # Student navigation config
│   │   ├── supabase.ts                # Supabase client & types
│   │   └── utils.ts                   # Utility functions
│   ├── pages/
│   │   ├── admin/
│   │   │   ├── Dashboard.tsx          # Admin overview & analytics
│   │   │   ├── Students.tsx           # Student management
│   │   │   ├── SubjectManagement.tsx  # Subject CRUD operations
│   │   │   ├── TeacherManagement.tsx  # Teacher management
│   │   │   └── Teachers.tsx           # Teacher list view
│   │   ├── student/
│   │   │   ├── Accomplishments.tsx    # Certificates & achievements
│   │   │   ├── BrowseCourses.tsx      # Course catalog
│   │   │   ├── Certificate.tsx        # Certificate generation
│   │   │   ├── CourseView.tsx         # Course details & lessons
│   │   │   ├── Dashboard.tsx          # Student home dashboard
│   │   │   ├── MyLearning.tsx         # Enrolled courses
│   │   │   └── TakeQuiz.tsx           # Quiz interface
│   │   ├── teacher/
│   │   │   ├── CourseDetail.tsx       # Course editing interface
│   │   │   ├── Courses.tsx            # Teacher's courses list
│   │   │   ├── Dashboard.tsx          # Teacher home dashboard
│   │   │   ├── Profile.tsx            # Teacher profile page
│   │   │   ├── Quizzes.tsx            # Quiz management
│   │   │   ├── Settings.tsx           # Account settings
│   │   │   └── Students.tsx           # Student analytics
│   │   ├── DashboardPage.tsx          # Role-based dashboard router
│   │   ├── LandingPage.tsx            # Public homepage
│   │   └── LoginPage.tsx              # Authentication page
│   ├── App.tsx                        # Main app component & routes
│   ├── index.css                      # Global styles
│   ├── main.tsx                       # App entry point
│   └── vite-env.d.ts                  # Vite type definitions
├── index.html                         # HTML entry point
├── package.json                       # Dependencies & scripts
├── postcss.config.js                  # PostCSS configuration
├── tailwind.config.js                 # Tailwind CSS configuration
├── tsconfig.json                      # TypeScript configuration
├── tsconfig.node.json                 # TypeScript config for Node
└── vite.config.ts                     # Vite configuration
```

---

## 🚀 Getting Started

Follow these detailed steps to get LearnAway running on your local machine.

### Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** version 18.0.0 or higher
  - Download from [nodejs.org](https://nodejs.org/)
  - Verify installation: `node --version`
- **npm** (comes with Node.js)
  - Verify installation: `npm --version`
- **Git** for version control
  - Download from [git-scm.com](https://git-scm.com/)
  - Verify installation: `git --version`
- **A code editor** (VS Code recommended)
- **A Supabase account** (free tier is sufficient)

---

### Step 1: Clone the Repository

Open your terminal and run:

```bash
# Clone the repository
git clone <your-repository-url>

# Navigate to the project directory
cd LearnAway1/LearnAway
```

> **Note:** Replace `<your-repository-url>` with the actual GitHub repository URL.

---

### Step 2: Install Dependencies

Install all required npm packages:

```bash
npm install
```

This will install all dependencies listed in `package.json`, including:
- React, TypeScript, Vite
- Tailwind CSS
- Supabase client
- All UI libraries

**Expected output:** You should see a progress bar and "added XXX packages" message.

---

### Step 3: Create a Supabase Project

1. **Go to [supabase.com](https://supabase.com)** and sign up/login
2. Click **"New Project"**
3. Fill in the project details:
   - **Name:** LearnAway (or your preferred name)
   - **Database Password:** Create a strong password (save this!)
   - **Region:** Choose the closest to your location
   - **Pricing Plan:** Free tier is sufficient
4. Click **"Create new project"**
5. Wait 2-3 minutes for the project to be provisioned

---

### Step 4: Set Up the Database Schema

1. In your Supabase project dashboard, navigate to the **SQL Editor** (left sidebar)
2. Click **"New Query"**
3. Open the file `database/schema.sql` from your local project
4. Copy the **entire contents** of the file
5. Paste it into the Supabase SQL Editor
6. Click **"Run"** (or press Ctrl+Enter)
7. Wait for the query to complete successfully

**What this does:**
- Creates all necessary tables (profiles, courses, lessons, quizzes, etc.)
- Sets up Row Level Security policies
- Creates database functions and triggers
- Inserts default subjects (Math, Science, English, etc.)

**Verification:** Go to **Table Editor** in Supabase. You should see tables like:
- profiles
- courses
- lessons
- quizzes
- subjects
- enrollments
- etc.

---

### Step 5: Get Supabase API Credentials

1. In your Supabase project, go to **Settings** (⚙️ icon) → **API**
2. You'll find two important values:
   - **Project URL** (looks like: `https://xxxxxxxxxxxxx.supabase.co`)
   - **anon/public key** (a long string starting with `eyJ...`)
3. **Keep these safe** - you'll need them in the next step

> ⚠️ **Security Note:** Never commit the anon key to public repositories. The `.env` file is already in `.gitignore`.

---

### Step 6: Configure Environment Variables

1. In the project root (`LearnAway1/LearnAway`), create a new file named `.env`
2. Add the following content:

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

3. Replace the placeholder values with your actual Supabase credentials from Step 5:
   - Replace `https://your-project-id.supabase.co` with your **Project URL**
   - Replace `your-anon-key-here` with your **anon/public key**

**Example `.env` file:**
```env
VITE_SUPABASE_URL=https://abcdefghijklmnop.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFiY2RlZmdoaWprbG1ub3AiLCJyb2xlIjoiYW5vbiIsImlhdCI6MTYzOTc1NDQwMCwiZXhwIjoxOTU1MzMwNDAwfQ.xxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

4. **Save the file**

---

### Step 7: Create Your First Admin User

Since the platform has role-based access, you need to create an admin account first:

#### Option A: Using Supabase Dashboard (Recommended)

1. In Supabase, go to **Authentication** → **Users**
2. Click **"Add user"** → **"Create new user"**
3. Fill in:
   - **Email:** your-admin@example.com
   - **Password:** Create a secure password
   - **Auto Confirm User:** ✅ Enable this
4. Click **"Create user"**
5. Copy the **User UID** (you'll see it in the user list)
6. Go to **Table Editor** → **profiles** table
7. Find the row with your user's ID
8. Edit the row and set:
   - `role` = `admin`
   - `full_name` = Your Name
   - `is_active` = `true`
9. Click **"Save"**

#### Option B: Using SQL Editor

1. Go to **SQL Editor** in Supabase
2. Run this query (replace the values):

```sql
-- First, create the auth user (replace email and password)
-- Note: You'll need to do this through the Supabase dashboard first

-- Then update the profile to admin
UPDATE public.profiles 
SET 
  role = 'admin',
  full_name = 'Admin User',
  is_active = true
WHERE email = 'your-admin@example.com';
```

---

### Step 8: Start the Development Server

Now you're ready to run the application!

```bash
npm run dev
```

**Expected output:**
```
  VITE v5.0.0  ready in 500 ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
  ➜  press h to show help
```

---

### Step 9: Access the Application

1. Open your web browser
2. Navigate to **http://localhost:5173**
3. You should see the LearnAway landing page
4. Click **"Get Started Free"** or **"Login"**
5. Enter your admin credentials (from Step 7)
6. You should be redirected to the Admin Dashboard

**🎉 Congratulations!** LearnAway is now running locally.

---

### Step 10: Create Additional Users (Optional)

Now that you're logged in as admin, you can:

1. **Create Teachers:**
   - Go to Admin Dashboard → Teacher Management
   - Click "Add Teacher"
   - Fill in the details
   - Assign subjects to the teacher

2. **Create Students:**
   - Go to Admin Dashboard → Students
   - Click "Add Student"
   - Fill in student information

3. **Create Courses (as Teacher):**
   - Logout from admin account
   - Login with teacher credentials
   - Go to Courses → Create New Course
   - Add lessons and quizzes

---

## 🔧 Troubleshooting

### Issue: Port 5173 is already in use

**Solution:**
```bash
# Kill the process using the port (Windows PowerShell)
netstat -ano | findstr :5173
taskkill /PID <PID> /F

# Or use a different port
npm run dev -- --port 3000
```

### Issue: "Missing Supabase environment variables" error

**Solution:**
1. Verify `.env` file exists in the project root
2. Check that variable names are exactly: `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`
3. Ensure there are no spaces around the `=` sign
4. Restart the dev server after creating/editing `.env`

### Issue: Database tables not showing up

**Solution:**
1. Check that you ran the **entire** `schema.sql` file
2. Look for errors in the SQL Editor output
3. Try running the schema again (it will show errors for existing tables, but that's OK)

### Issue: Can't login / "Invalid credentials"

**Solution:**
1. Verify the user exists in Authentication → Users
2. Check that the user's email is confirmed (auto-confirm should be enabled)
3. Ensure the profile exists in the profiles table with `is_active = true`
4. Check that the role is set correctly

### Issue: npm install fails

**Solution:**
```bash
# Clear npm cache
npm cache clean --force

# Delete node_modules and package-lock.json
rm -rf node_modules package-lock.json

# Reinstall
npm install
```

### Issue: TypeScript errors in editor

**Solution:**
1. Ensure you're using Node.js 18+
2. Restart your code editor
3. Run `npm install` again to ensure all type definitions are installed

---

## 📱 Next Steps

Once you have the application running:

1. ✅ Explore the admin dashboard
2. ✅ Create a few test teachers and students
3. ✅ Create sample courses with lessons
4. ✅ Add quizzes to test the assessment system
5. ✅ Test the student experience by logging in as a student
6. ✅ Review the database structure in Supabase
7. ✅ Customize the landing page content
8. ✅ Configure email templates in Supabase (optional)

---

## 🆘 Still Having Issues?

If you encounter problems not covered here:

1. Check the browser console for errors (F12 → Console tab)
2. Check the terminal for server errors
3. Review Supabase logs (Logs section in dashboard)
4. Open an issue on GitHub with:
   - Error message
   - Steps to reproduce
   - Your environment (OS, Node version, etc.)

---

## 🗄️ Database Schema

### Core Tables

#### **profiles**
Extends Supabase auth.users with additional user information
- Stores: role, full_name, school_name, grade_level, location, etc.
- Roles: `student`, `teacher`, `admin`

#### **subjects**
Available subjects in the curriculum
- Examples: Mathematics, Science, English, French, etc.

#### **courses**
Educational courses created by teachers
- Linked to: subject, teacher
- Status: `draft`, `published`, `archived`
- Contains: title, description, grade_level, difficulty

#### **lessons**
Individual lessons within courses
- Contains: title, content, video_url, audio_url, document_url
- Ordered by: order_index

#### **quizzes**
Assessments for courses/lessons
- Settings: time_limit, passing_score, max_attempts
- Options: shuffle_questions, show_correct_answers

#### **quiz_questions**
Individual questions in quizzes
- Types: `multiple_choice`, `true_false`, `short_answer`, `essay`

#### **quiz_question_options**
Answer options for multiple-choice questions

#### **enrollments**
Student course enrollments
- Tracks: progress_percentage, completion status

#### **lesson_progress**
Student progress on individual lessons
- Tracks: completion, time_spent

#### **quiz_attempts**
Student quiz submissions
- Stores: score, answers, attempt_number

#### **teacher_subject_assignments**
Admin-managed teacher-subject relationships

#### **notifications**
User notifications system

#### **course_analytics**
Daily course performance metrics

### Security
- **Row Level Security (RLS)** enabled on all tables
- Role-based access policies
- Secure authentication with Supabase Auth

---

## 👥 User Roles

### 🎓 Student
- Browse and enroll in courses
- Access lessons and complete quizzes
- Track learning progress
- Earn certificates

### 👨‍🏫 Teacher
- Create and manage courses
- Upload educational content
- Design quizzes and assessments
- Monitor student performance

### 👨‍💼 Admin
- Manage users (students & teachers)
- Assign teachers to subjects
- Oversee platform content
- View system analytics

---

## ⚙️ Environment Setup

### Required Environment Variables

```env
# Supabase Configuration
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

### Obtaining Supabase Credentials

1. Create a project at [supabase.com](https://supabase.com)
2. Go to Project Settings > API
3. Copy the Project URL and anon/public key

---

## 💻 Development

### Available Scripts

```bash
# Start development server
npm run dev

# Type check
npm run build

# Preview production build
npm run preview

# Lint code
npm run lint
```

### Code Style
- TypeScript strict mode enabled
- ESLint configured for React
- Tailwind CSS for styling
- Component-based architecture

### Development Guidelines
1. Use TypeScript for all new files
2. Follow React Hooks best practices
3. Implement responsive design (mobile-first)
4. Add proper error handling
5. Write descriptive commit messages

---

## 📦 Build & Deployment

### Local Production Build

Test the production build locally before deploying:

```bash
npm run build
```

Output will be in the `dist/` directory. You can preview it with:

```bash
npm run preview
```

---

### Deployment to Vercel (Recommended) ⚡

Vercel provides the fastest and easiest deployment for Vite/React applications.

#### Method 1: Deploy via Vercel Dashboard (Easiest)

1. **Push your code to GitHub**
   ```bash
   git add .
   git commit -m "Ready for deployment"
   git push origin main
   ```

2. **Go to [vercel.com](https://vercel.com)** and sign up/login

3. **Click "Add New Project"**

4. **Import your GitHub repository**
   - Select your LearnAway repository
   - Click "Import"

5. **Configure Project Settings**
   - **Framework Preset:** Vite (should auto-detect)
   - **Root Directory:** `LearnAway` (if your project is in a subfolder)
   - **Build Command:** `npm run build` (default)
   - **Output Directory:** `dist` (default)

6. **Add Environment Variables** ⚠️ CRITICAL
   - Click "Environment Variables"
   - Add each variable:
     ```
     VITE_SUPABASE_URL = https://bkzwxycrwnbqasilyyqp.supabase.co
     VITE_SUPABASE_ANON_KEY = your-anon-key
     VITE_APP_ENV = production
     ```
   - Apply to: **Production, Preview, and Development**

7. **Click "Deploy"**
   - Wait 2-3 minutes for the build to complete
   - You'll get a live URL like: `your-project.vercel.app`

8. **Verification**
   - Visit your deployed URL
   - Test login functionality
   - Check that courses and content load properly

#### Method 2: Deploy via Vercel CLI

```bash
# Install Vercel CLI globally
npm install -g vercel

# Login to Vercel
vercel login

# Deploy to production
vercel --prod
```

Follow the prompts to:
- Link to existing project or create new one
- Set environment variables when prompted

#### Troubleshooting Vercel Deployment

**Issue: Build fails with "Cannot find module"**
- Solution: Ensure all dependencies are in `dependencies` (not `devDependencies`)
- Run `npm install` locally first to verify

**Issue: Environment variables not working**
- Solution: 
  - Verify variable names start with `VITE_`
  - Redeploy after adding environment variables
  - Check Vercel dashboard → Settings → Environment Variables

**Issue: 404 on page refresh**
- Solution: Create `vercel.json` in project root:
  ```json
  {
    "rewrites": [
      {
        "source": "/(.*)",
        "destination": "/index.html"
      }
    ]
  }
  ```

**Issue: Supabase connection errors**
- Solution: Check that Supabase URL and anon key are correct in Vercel environment variables
- Ensure Supabase project is not paused (check Supabase dashboard)

---

### Deployment to Netlify

#### Via Netlify Dashboard

1. **Push code to GitHub** (same as Vercel step 1)

2. **Go to [netlify.com](https://netlify.com)** and sign up/login

3. **Click "Add new site" → "Import an existing project"**

4. **Connect to GitHub and select your repository**

5. **Configure build settings:**
   - **Build command:** `npm run build`
   - **Publish directory:** `dist`
   - **Base directory:** `LearnAway` (if in subfolder)

6. **Add Environment Variables:**
   - Go to Site settings → Environment variables
   - Add all `VITE_*` variables

7. **Deploy site**

#### Via Netlify CLI

```bash
# Install Netlify CLI
npm install -g netlify-cli

# Login
netlify login

# Deploy to production
netlify deploy --prod
```

#### Fix for React Router on Netlify

Create `public/_redirects` file:
```
/*    /index.html   200
```

---

### Manual Deployment (Any Static Host)

Works with: GitHub Pages, AWS S3, DigitalOcean, etc.

1. **Build the project**
   ```bash
   npm run build
   ```

2. **Configure environment variables**
   - Set up env vars in your hosting platform before building
   - OR use build-time variable injection

3. **Upload the `dist/` folder contents**
   - Use FTP, SCP, or hosting provider's upload tool
   - Ensure all files in `dist/` are uploaded to the web root

4. **Configure server for SPA routing**
   - All routes should serve `index.html`
   - Example for Apache (`.htaccess`):
     ```apache
     <IfModule mod_rewrite.c>
       RewriteEngine On
       RewriteBase /
       RewriteRule ^index\.html$ - [L]
       RewriteCond %{REQUEST_FILENAME} !-f
       RewriteCond %{REQUEST_FILENAME} !-d
       RewriteRule . /index.html [L]
     </IfModule>
     ```

---

### Post-Deployment Checklist ✅

After deploying, verify:

- [ ] Landing page loads correctly
- [ ] Login/signup works
- [ ] Admin dashboard accessible
- [ ] Teacher dashboard functions properly
- [ ] Student portal works
- [ ] Courses and lessons display
- [ ] Quizzes can be taken
- [ ] Images and assets load
- [ ] No console errors (F12 → Console)
- [ ] Mobile responsive design works
- [ ] SSL/HTTPS is enabled
- [ ] Custom domain configured (optional)

---

### Continuous Deployment (Automatic Updates)

Both Vercel and Netlify support automatic deployments:

1. **Push changes to GitHub:**
   ```bash
   git add .
   git commit -m "Update feature X"
   git push origin main
   ```

2. **Automatic build & deploy:**
   - Vercel/Netlify automatically detects the push
   - Builds the project
   - Deploys to production
   - Usually takes 2-3 minutes

3. **Monitor deployment:**
   - Check dashboard for build status
   - Review build logs if issues occur
   - Get instant preview URLs for each deployment

---

## 🤝 Contributing

We welcome contributions! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

### Development Priorities
- [ ] Implement offline storage with Service Workers
- [ ] Add Progressive Web App (PWA) support
- [ ] Integrate additional African languages
- [ ] Enhance mobile responsiveness
- [ ] Add video streaming optimization
- [ ] Implement peer-to-peer content sharing

---

## 📄 License

This project is part of an educational initiative to improve access to quality education in rural African communities.

---

## 📞 Contact & Support

For questions, issues, or contributions:
- Open an issue on GitHub
- Contact the development team
- Visit our community forum

---

## 🙏 Acknowledgments

- Built for rural African education communities
- Inspired by the need to bridge the digital divide
- Designed with offline-first principles
- Culturally relevant content for African students

---

<div align="center">

**LearnAway** - Empowering Rural Education, One Student at a Time 🌍📚

Made with ❤️ for African Education

</div>
