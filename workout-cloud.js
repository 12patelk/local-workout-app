(() => {
  'use strict';
  const pageSize = 500;

  function connect(client) {
    async function readHistory() {
      const rows = new Map();
      for (let offset = 0; ; offset += pageSize) {
        const { data, error } = await client.from('workout_logs')
          .select('id,created_at,workout_date,split_name,option_name,phase,session_data')
          .order('workout_date', { ascending: false })
          .order('created_at', { ascending: false })
          .order('id', { ascending: false })
          .range(offset, offset + pageSize - 1);
        if (error) throw error;
        for (const row of data) rows.set(row.id, row);
        if (data.length < pageSize) return [...rows.values()];
      }
    }

    return {
      async load() {
        const { data: ready, error } = await client.rpc('workout_private_sync_ready');
        if (error) throw new Error('Private sync is awaiting database setup.');
        if (ready !== true) throw new Error('Sign in with the email set up for this tracker.');
        const [history, snapshot] = await Promise.all([
          readHistory(),
          client.from('workout_health_snapshots').select('daily').maybeSingle()
        ]);
        if (snapshot.error) throw snapshot.error;
        return { history, health: snapshot.data?.daily ?? {} };
      },
      async save(entry, original) {
        const table = client.from('workout_logs');
        const query = original
          ? table.update({ session_data: entry.session_data })
              .eq('id', original.id).eq('user_id', entry.user_id)
              .eq('session_data', JSON.stringify(original.session_data))
          : table.insert(entry);
        const { data, error } = await query
          .select('id,created_at,workout_date,split_name,option_name,phase,session_data').single();
        if (error) throw error;
        return data;
      },
      async saveHealth(userId, file) {
        if (file.size > 1000000) throw new Error('Choose a workout health summary under 1 MB.');
        const parsed = JSON.parse(await file.text());
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          throw new Error('Choose the workout health summary JSON file.');
        }
        const daily = Object.create(null);
        for (const [date, record] of Object.entries(parsed)) {
          if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !record || typeof record !== 'object') {
            throw new Error('The summary must contain dated sleep and exercise minutes.');
          }
          const values = Object.fromEntries(['sleep', 'activity'].flatMap(metric => {
            const value = record[metric];
            if (Number.isInteger(value) && value > 0 && value <= 1440) return [[metric, value]];
            return [];
          }));
          if (Object.keys(values).length) daily[date] = values;
        }
        if (!Object.keys(daily).length) throw new Error('The summary did not contain sleep or exercise minutes.');
        const { error } = await client.from('workout_health_snapshots').upsert({ user_id: userId, daily });
        if (error) throw error;
        return daily;
      }
    };
  }

  globalThis.WorkoutCloud = { connect };
})();
