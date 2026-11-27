
const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');
const WebSocket = require('ws');

require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_KEY;
const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  },
  realtime: {
    transport: WebSocket
  }
});

// Helper function to convert a title to a URL-friendly slug
const toSlug = (title) => {
  if (!title) return '';
  return title
    .toLowerCase()
    .replace(/ /g, '-')
    .replace(/[^\w-]+/g, ''); // remove non-alphanumeric characters
};

async function generateSitemap() {
  const baseUrl = 'https://www.pefak56church.top';
  const pagesDir = path.resolve(__dirname, './src/pages');
  const academyPagesDir = path.resolve(__dirname, './src/pages/academy');
  const ictTeamPagesDir = path.resolve(__dirname, './src/pages/ict-team');
  const sitemapPath = path.resolve(__dirname, './public/sitemap.xml');

  // Pages to exclude from the sitemap
  const exclude = [
    'Admin.jsx',
    'AdminLogin.jsx',
    'NotFound.jsx',
    'Profile.jsx',
    'ChurchDepartmentReader.jsx',
    'ChurchImportanceReader.jsx',
    'EventReader.jsx',
    'LessonReader.jsx',
    'SermonReader.jsx',
    'BlogReader.jsx',
    'Auth.jsx', // Exclude since it contains login, register, forgot-password, and reset-password
  ];

  // Helper function to convert CamelCase to kebab-case
  const toKebabCase = (str) => {
    if (str === 'Home') return ''; // Root path for Home
    const newStr = str.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
    return `/${newStr}`;
  };

  // Fetch dynamic routes from Supabase
  const fetchDynamicRoutes = async (table, routePrefix, select = 'title') => {
    const { data, error } = await supabase.from(table).select(select);
    if (error) {
      console.error(`Error fetching ${table}:`, error);
      return [];
    }
    return data.map((item) => ({ route: `${routePrefix}/${toSlug(item[select])}` }));
  };

  try {
    // Read main pages
    const mainFiles = await fs.promises.readdir(pagesDir);
    const staticPages = mainFiles
      .filter((file) => file.endsWith('.jsx') && !exclude.includes(file))
      .map((file) => {
        const pageName = file.replace('.jsx', '');
        const route = toKebabCase(pageName);
        return { route };
      });

    // Read academy pages
    const academyFiles = await fs.promises.readdir(academyPagesDir);
    const academyPages = academyFiles
      .filter((file) => file.endsWith('.jsx') && !exclude.includes(file))
      .map((file) => {
        const pageName = file.replace('.jsx', '');
        const route = `/academy${toKebabCase(pageName)}`;
        return { route };
      });
      
    // Read ict-team pages
    const ictTeamFiles = await fs.promises.readdir(ictTeamPagesDir);
    const ictTeamPages = ictTeamFiles
      .filter((file) => file.endsWith('.jsx') && !exclude.includes(file))
      .map((file) => {
        const pageName = file.replace('.jsx', '');
        const route = `/ict-team${toKebabCase(pageName)}`;
        return { route };
      });

    // Fetch dynamic routes
    const sermonRoutes = await fetchDynamicRoutes('sermons', '/sermons');
    const lessonRoutes = await fetchDynamicRoutes('jesus_lessons', '/lessons', 'lesson_title');
    const eventRoutes = await fetchDynamicRoutes('events', '/event');
    const blogRoutes = await fetchDynamicRoutes('posts', '/blog');
    const churchDepartmentRoutes = await fetchDynamicRoutes('church_departments', '/church-department', 'name');
    const churchImportanceRoutes = await fetchDynamicRoutes('church_importance', '/church-importance', 'title');
    const dynamicRoutes = [...sermonRoutes, ...lessonRoutes, ...eventRoutes, ...blogRoutes, ...churchDepartmentRoutes, ...churchImportanceRoutes];

    // Combine all pages
    const allPages = [...staticPages, ...academyPages, ...ictTeamPages, ...dynamicRoutes];

    const urls = allPages.map(({ route }) => {
        const lastmod = new Date().toISOString();
        return `
  <url>
    <loc>${baseUrl}${route}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>daily</changefreq>
  </url>`;
      });

    const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('')}
</urlset>`;

    await fs.promises.writeFile(sitemapPath, sitemap);
    console.log('Sitemap generated successfully!');
  } catch (error) {
    console.error('Error generating sitemap:', error);
  }
}

generateSitemap();
