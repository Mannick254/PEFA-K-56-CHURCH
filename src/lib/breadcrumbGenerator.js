export const generateBreadcrumbs = (pathname) => {
  const pathSegments = pathname.split('/').filter(segment => segment);
  const capitalize = (str) => str.charAt(0).toUpperCase() + str.slice(1).replace(/-/g, ' ');

  const breadcrumbs = [
    { name: 'Home', href: '/' }
  ];

  let currentPath = '';
  pathSegments.forEach(segment => {
    currentPath += `/${segment}`;
    breadcrumbs.push({
      name: capitalize(segment),
      href: currentPath
    });
  });

  return breadcrumbs;
};