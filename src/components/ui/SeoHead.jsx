import { Helmet } from 'react-helmet-async';
import { useSchool } from '../../context/useSchool';

const SeoHead = ({ title, description, keywords }) => {
  const { school } = useSchool();
  const fullTitle = title
    ? `${title} | ${school.name}`
    : `${school.name} | Empowering Minds, Inspiring Excellence`;
  const metaDesc =
    description ||
    `${school.name} in ${school.contact.address} — dedicated to holistic student development, academic rigor, and strong values.`;

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={metaDesc} />
      {keywords ? <meta name="keywords" content={keywords} /> : null}
      <link rel="icon" type="image/png" href={school.logoUrl} />
    </Helmet>
  );
};

export default SeoHead;
