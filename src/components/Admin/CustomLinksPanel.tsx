// src/components/Admin/CustomLinksPanel.tsx
'use client';
import { useEffect, useState } from 'react';
import styles from './SecurityPanel.module.css'; // Reusing styles for consistency

type Link = {
  id: string;
  slug: string;
  resumeId: string;
  publicIdentifier?: string;
  createdAt: string;
};

export default function CustomLinksPanel() {
  const [links, setLinks] = useState<Link[]>([]);
  const [slug, setSlug] = useState('');
  const [publicIdentifier, setPublicIdentifier] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchData = () => {
    fetch('/api/admin/custom-links')
      .then(r => r.json())
      .then(data => {
        setLinks(data.links || []);
        setLoading(false);
      });
  };

  useEffect(() => { fetchData(); }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/custom-links', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slug, publicIdentifier }), // Changed from resumeId
    });
    if (res.ok) {
      setSlug('');
      setPublicIdentifier(''); // Changed from setResumeId('')
      fetchData();
    }
  };

  const handleDelete = async (linkSlug: string) => {
    await fetch('/api/admin/custom-links', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slug: linkSlug }),
    });
    fetchData();
  };

  if (loading) return <p>Loading links...</p>;

  return (
    <div className={styles.card}>
      <h3 className={styles.cardTitle}>🔗 Custom Public Links</h3>
      <form onSubmit={handleCreate} className={styles.blockForm}>
        <input 
          placeholder="Custom Slug (e.g., john-doe)" 
          value={slug} 
          onChange={e => setSlug(e.target.value)} 
          required 
        />
        <input 
          placeholder="Public Identifier (e.g., user-name-1234)" // Updated placeholder
          value={publicIdentifier} // Updated state binding
          onChange={e => setPublicIdentifier(e.target.value)} // Updated state setter
          required 
        />
        <button type="submit" className={styles.btn}>Create Link</button>
      </form>

      <table className={styles.blockTable}>
        <thead>
          <tr>
            <th>Slug</th>
            <th>Target Public ID</th>
            <th>Created</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {links.map(link => (
            <tr key={link.id}>
              <td><code>/{link.slug}</code></td>
              {/* Show publicIdentifier if available, otherwise fallback to resumeId */}
              <td className={styles.idCell}>{link.publicIdentifier || link.resumeId}</td> 
              <td>{new Date(link.createdAt).toLocaleDateString()}</td>
              <td><button className={`${styles.btn} ${styles.btnDanger} ${styles.btnSmall}`} onClick={() => handleDelete(link.slug)}>Delete</button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}