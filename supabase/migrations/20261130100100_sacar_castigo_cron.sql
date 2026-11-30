-- Se apaga la tarea que restaba 1 punto por hora sin votar
select cron.unschedule('castigo-sin-voto') where exists (select 1 from cron.job where jobname = 'castigo-sin-voto');
